export interface DownloadFileOptions {
  /** The file's type, such as `"text/csv;charset=utf-8"`. Without it a `Blob` keeps its own, and for the rest the ending of the name says it. */
  type?: string | undefined;
}

// A Map, for an object also answers to "constructor".
const types = new Map([
  ["csv", "text/csv;charset=utf-8"],
  ["html", "text/html;charset=utf-8"],
  ["ics", "text/calendar;charset=utf-8"],
  ["json", "application/json"],
  ["md", "text/markdown;charset=utf-8"],
  ["svg", "image/svg+xml"],
  ["tsv", "text/tab-separated-values;charset=utf-8"],
  ["txt", "text/plain;charset=utf-8"],
  ["xml", "application/xml"],
]);

const typeOf = (name: string) => types.get(/\.([a-z]+)$/i.exec(name)?.[1]?.toLowerCase() ?? "");

/** What Windows refuses in a name, such as the colon of a time, and what would be a folder. */
// biome-ignore lint/suspicious/noControlCharactersInRegex: Windows refuses these too
// eslint-disable-next-line -- it looks for control characters
const FORBIDDEN = /[<>:"/\\|?*\u0000-\u001f\u007f]/g;

function safeName(name: string): string {
  // Windows takes no dot and no space at the end.
  const safe = name
    .replace(FORBIDDEN, "-")
    .trim()
    .replace(/[. ]+$/, "");
  // An empty title in `${title}.csv` leaves only the ending.
  return !safe || (safe.lastIndexOf(".") === 0 && typeOf(safe)) ? `file${safe}` : safe;
}

function toBlob(data: Blob | string | object, name: string, type: string | undefined): Blob {
  if (data instanceof Blob) return type ? data.slice(0, data.size, type) : data;
  if (typeof data === "string") {
    return new Blob([data], { type: type ?? typeOf(name) ?? "text/plain;charset=utf-8" });
  }
  if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) {
    // Bytes, not an object with a number for each key.
    return new Blob([data as BlobPart], {
      type: type ?? typeOf(name) ?? "application/octet-stream",
    });
  }
  return new Blob([JSON.stringify(data, null, 2)], {
    type: type ?? typeOf(name) ?? "application/json",
  });
}

/**
 * Has the browser save something as a file: a string as text, a `Blob` or bytes as they are, any other
 * object as JSON that people can read. Give the name with its ending; signs that Windows refuses
 * become a dash. Call it from a press: browsers may stop a download that nobody asked for.
 *
 * A string is what the file holds, never an address. A file on your server needs no script: a link
 * with `download` shows how far it is. For a canvas, pass the blob that `toBlob` gives.
 *
 * It can't tell whether the file was saved. An iPhone may show it first, with a button of its own, and
 * the browsers inside some apps save nothing at all.
 */
export function downloadFile(
  data: Blob | string | object,
  name: string,
  { type }: DownloadFileOptions = {},
): void {
  if (typeof document === "undefined") {
    throw new Error("downloadFile needs a browser: call it when somebody presses a button.");
  }
  const safe = safeName(name);
  const url = URL.createObjectURL(toBlob(data, safe, type));
  // Never put into the page, so the focus stays where it is.
  const link = document.createElement("a");
  link.href = url;
  link.download = safe;
  link.click();
  // Not at once: Safari reads the file only later, and would save an empty one.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
