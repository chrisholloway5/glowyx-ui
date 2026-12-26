/** One cue of a WebVTT file: a caption, a chapter or the place of a preview picture. */
export interface MediaCue {
  /** The file's own id, or `cue-` and its number when it has none or has it twice. */
  id: string;
  /** In seconds. */
  start: number;
  /** In seconds. */
  end: number;
  /** Plain text without tags. Put it in the page as text, never as HTML. */
  text: string;
  /** Who speaks, from `<v Name>`. When several do, their names stand in the text instead. */
  speaker?: string | undefined;
}

/** A preview picture, or its part of one large picture. */
export interface MediaThumbnail {
  src: string;
  /** Where the part begins, in pixels of the large picture. */
  x: number;
  y: number;
  /** The size of the part. Without it the whole picture is meant. */
  width?: number | undefined;
  height?: number | undefined;
}

const TIME = String.raw`(?:(\d+):)?([0-5]?\d):([0-5]?\d)[.,](\d{3})`;
const timing = new RegExp(String.raw`^\s*${TIME}\s*-->\s*${TIME}(?!\S)`);

/** A map, as an object would also have an answer for `&constructor;`. */
const entities = new Map([
  ["amp", "&"],
  ["lt", "<"],
  ["gt", ">"],
  ["quot", '"'],
  ["apos", "'"],
  ["nbsp", "\u00a0"],
  ["lrm", "\u200e"],
  ["rlm", "\u200f"],
]);

const seconds = (time: readonly (string | undefined)[]) => {
  const [hours, minutes, whole, thousandths] = time.map((part) => Number(part ?? 0));
  // Whole thousandths first, or 0.1 + 0.2 would show up in the times.
  return (
    ((((hours ?? 0) * 60 + (minutes ?? 0)) * 60 + (whole ?? 0)) * 1000 + (thousandths ?? 0)) / 1000
  );
};

function character(code: number): string {
  const valid = code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff);
  return String.fromCodePoint(valid ? code : 0xfffd);
}

/** In one go, so that `&amp;lt;` ends as `&lt;` and not as a bracket. */
const decode = (text: string) =>
  text.replace(/&(?:#x([\da-f]+)|#(\d+)|([a-z]+));/gi, (all, hex, decimal, name) => {
    if (hex) return character(Number.parseInt(hex, 16));
    if (decimal) return character(Number(decimal));
    return entities.get(name) ?? all;
  });

/** Letters, a slash or a time begin a tag. A bare `<`, as in "3 < 4", stays. */
const plain = (text: string) =>
  decode(text.replace(/<(?:\/?[a-z][^<>]*|\/|[\d:.]+)>/gi, "")).trim();

function contentOf(lines: readonly string[]): Pick<MediaCue, "text" | "speaker"> {
  const raw = lines.join("\n");
  const voice = /<v(?:\.[^\s<>]*)?[ \t\n]+([^ \t\n<>][^<>]*)>/gi;
  const speakers = [...raw.matchAll(voice)].map(([, name = ""]) => decode(name).trim());
  if (new Set(speakers).size > 1) {
    // One name for all would put words into somebody's mouth.
    return { text: plain(raw.replace(voice, (_, name: string) => `${name.trim()}: `)) };
  }
  const [speaker] = speakers;
  return speaker ? { text: plain(raw), speaker } : { text: plain(raw) };
}

/**
 * Reads the text of a WebVTT file into cues, in order of their start. Styles, regions, notes and the
 * places of cues are skipped, and a cue with a broken time or without a word is left out. It also
 * takes the commas and the missing first line of an SRT file. It fetches nothing.
 */
export function parseVtt(text: string): MediaCue[] {
  const cues: MediaCue[] = [];
  const ids = new Set<string>();
  let count = 0;

  const add = (id: string, times: RegExpExecArray | null, lines: readonly string[]) => {
    count++;
    if (!times) return;
    const start = seconds(times.slice(1, 5));
    const end = seconds(times.slice(5, 9));
    const content = contentOf(lines);
    if (end <= start || !content.text) return;
    let own = id.trim() || `cue-${count}`;
    // Joined files begin to count anew, and a list in the page needs each id once.
    if (ids.has(own)) own = `cue-${count}`;
    while (ids.has(own)) own += "-2";
    ids.add(own);
    cues.push({ id: own, start, end, ...content });
  };

  const body = text
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .replace(/^WEBVTT[^\n]*/, "");
  for (const block of body.split(/\n{2,}/)) {
    const lines = block.replace(/^\n/, "").split("\n");
    if (/^(?:NOTE(?=\s|$)|(?:STYLE|REGION)\s*$)/.test(lines[0] ?? "")) continue;
    // An arrow begins a cue also when the empty line before it is missing.
    let id = "";
    let open: { id: string; times: RegExpExecArray | null; lines: string[] } | undefined;
    for (const line of lines) {
      if (line.includes("-->")) {
        if (open) add(open.id, open.times, open.lines);
        open = { id, times: timing.exec(line), lines: [] };
        id = "";
      } else if (open) open.lines.push(line);
      else id = line;
    }
    if (open) add(open.id, open.times, open.lines);
  }
  return cues.sort((a, b) => a.start - b.start);
}

/** An address in the file, taken from where the file is. `undefined` when it can't be one. */
function resolve(src: string, base: string | undefined): string | undefined {
  const absolute = /^(?:[a-z][a-z\d+.-]*:|\/)/i;
  if (!base) return src;
  if (/^[a-z][a-z\d+.-]*:/i.test(base)) {
    try {
      return new URL(src, base).href;
    } catch {
      return undefined;
    }
  }
  // The file's own address is a path. The browser takes it from the page, a server has no page.
  if (absolute.test(src)) return src;
  const [path = ""] = base.split(/[?#]/, 1);
  return path.slice(0, path.lastIndexOf("/") + 1) + src;
}

/**
 * The preview picture for a time. `cues` come from `parseVtt`; the text of each is an address, with
 * `#xywh=x,y,width,height` when it is a part of one large picture. `baseUrl` is the address of the
 * WebVTT file, from which relative ones are taken. `undefined` between two cues.
 */
export function thumbnailAt(
  cues: readonly MediaCue[],
  seconds: number,
  baseUrl?: string | undefined,
): MediaThumbnail | undefined {
  let low = 0;
  let high = cues.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if ((cues[middle] as MediaCue).start <= seconds) low = middle + 1;
    else high = middle;
  }
  const cue = cues[low - 1];
  if (!cue || !(seconds < cue.end)) return undefined;

  const [address = "", fragment = ""] = cue.text.split(/#(?=xywh=)/);
  const part = /^xywh=(?:pixel:)?(\d+),(\d+),(\d+),(\d+)$/.exec(fragment.trim());
  // A part we can't read: the whole sheet would be the wrong picture.
  if (fragment && !part) return undefined;
  const src = resolve(address.trim(), baseUrl);
  if (!src) return undefined;
  if (!part) return { src, x: 0, y: 0 };
  const [x, y, width, height] = part.slice(1).map(Number) as [number, number, number, number];
  return { src, x, y, width, height };
}
