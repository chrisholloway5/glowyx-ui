/**
 * What packages/ui/CHANGELOG.md says of each version, for the site's own pages and their feed. For
 * server files and scripts alone. It reads the few marks of Markdown that a changelog has, and stops at
 * any other one: then the page would show the mark and not what it means.
 */
import { npmVersion } from "./on-npm.ts";
import { readRepo } from "./repo.ts";

export type Inline =
  | string
  | { code: string }
  | { strong: readonly Inline[] }
  | { href: string; words: readonly Inline[] };

export type Block =
  | { kind: "text"; words: readonly Inline[] }
  | { kind: "list"; items: readonly (readonly Block[])[] }
  | { kind: "code"; lang: string; code: string };

/** What stands under a heading, and under the smaller headings in it. */
export interface Part {
  id: string;
  title: string;
  blocks: readonly Block[];
  groups: readonly Omit<Part, "groups">[];
}

export interface Release {
  /** "0.2.2" */
  version: string;
  /** "2026-12-26" */
  day: string;
  /** Its page: "/changelog/0-2-2/". A dot in an address looks like the end of a file's name. */
  path: `/changelog/${string}/`;
  /** What stands before the first heading. */
  opening: readonly Block[];
  parts: readonly Part[];
  /** Its part of the changelog, without its heading. */
  text: string;
}

export const CHANGELOG = "/changelog/";
export const FEED = "/changelog/feed.xml";

const INLINE =
  /(?<ticks>`+)(?<code>.+?)\k<ticks>|\*\*(?<strong>.+?)\*\*(?!\*)|(?<!!)\[(?<words>(?:`[^`]*`|[^\]`])*)\]\((?<href>[^)\s]+)\)/s;
/** What is left of a mark that was never closed, or that nobody here knows. */
const LEFT = /`|\*\*|\]\(|!\[|<\/?[a-z]/i;

/** The words of a line, with what is code, bold or a link in it. */
export function inline(text: string): Inline[] {
  const found = INLINE.exec(text);
  if (!found?.groups) {
    const [mark] = LEFT.exec(text) ?? [];
    if (mark) throw new Error(`The changelog has "${mark}" where it means nothing: ${text}`);
    return text ? [text] : [];
  }
  const { code, strong, words, href } = found.groups;
  const after = found.index + found[0].length;
  // Two ticks let code hold one, with a space at either side.
  const own: Inline =
    code !== undefined
      ? { code: code.replace(/^ (.*`.*) $/, "$1") }
      : strong !== undefined
        ? { strong: inline(strong) }
        : { href: href ?? "", words: inline(words ?? "") };
  return [...inline(text.slice(0, found.index)), own, ...inline(text.slice(after))];
}

const OTHER = /^(?:\d+[.)] |[*+>] |[|]|#{1,6} |(?:-{3,}|\*{3,}|_{3,})$)/;

/** Paragraphs, lists and boxes of code. */
export function blocksOf(text: string): Block[] {
  const lines = text.split("\n").map((line) => line.trimEnd());
  const blocks: Block[] = [];
  let at = 0;
  while (at < lines.length) {
    const line = lines[at] ?? "";
    const fence = /^(`{3,})(\w*)$/.exec(line);
    if (line === "") {
      at += 1;
    } else if (fence) {
      const end = lines.indexOf(fence[1] ?? "", at + 1);
      if (end < 0)
        throw new Error(`The changelog opens a box of code and never closes it: ${line}`);
      blocks.push({
        kind: "code",
        lang: fence[2] || "text",
        code: lines.slice(at + 1, end).join("\n"),
      });
      at = end + 1;
    } else if (line.startsWith("- ")) {
      const items: string[][] = [];
      // What is moved in belongs to the item before it, and so do the empty lines between.
      for (; at < lines.length; at += 1) {
        const next = lines[at] ?? "";
        if (next.startsWith("- ")) items.push([next.slice(2)]);
        else if (next.startsWith("  ")) items.at(-1)?.push(next.slice(2));
        else if (next === "" && /^(?: {2}|- )/.test(lines.slice(at).find(Boolean) ?? ""))
          items.at(-1)?.push("");
        else break;
      }
      blocks.push({ kind: "list", items: items.map((own) => blocksOf(own.join("\n"))) });
    } else if (OTHER.test(line)) {
      throw new Error(`The site can't draw this line of the changelog: ${line}`);
    } else {
      const own: string[] = [];
      for (; at < lines.length; at += 1) {
        const next = lines[at] ?? "";
        if (next === "" || next.startsWith("- ") || next.startsWith("```")) break;
        own.push(next.trim());
      }
      blocks.push({ kind: "text", words: inline(own.join(" ")) });
    }
  }
  return blocks;
}

const idOf = (title: string) =>
  title
    .toLowerCase()
    .replaceAll("`", "")
    .replace(/[^a-z\d]+/g, "-")
    .replace(/^-|-$/g, "");

/** Cuts a text at its headings of one size: what stands before the first, and each with its title. */
function cut(text: string, size: 3 | 4) {
  const [before = "", ...rest] = text.split(new RegExp(`^${"#".repeat(size)} `, "m"));
  return {
    before,
    parts: rest.map((part) => {
      const end = part.indexOf("\n");
      return end < 0 ? [part, ""] : [part.slice(0, end), part.slice(end + 1)];
    }) as [title: string, text: string][],
  };
}

/** Reads the changelog, whose first version is the newest. `days` has the day of each. */
export function releasesIn(changelog: string, days: Readonly<Record<string, string>>): Release[] {
  const [, ...entries] = changelog.replaceAll("\r\n", "\n").split(/^## /m);
  return entries.map((entry) => {
    const end = `${entry}\n`.indexOf("\n");
    const version = entry.slice(0, end).trim();
    const text = entry.slice(end + 1).trim();
    const day = days[version];
    if (!day) throw new Error(`${version} has no day in scripts/release/days.json`);
    const { before, parts } = cut(text, 3);
    return {
      version,
      day,
      path: `${CHANGELOG}${version.replaceAll(".", "-")}/` as const,
      opening: blocksOf(before),
      parts: parts.map(([title, own]) => {
        const { before: first, parts: groups } = cut(own, 4);
        return {
          id: idOf(title),
          title,
          blocks: blocksOf(first),
          groups: groups.map(([name, words]) => ({
            id: `${idOf(title)}-${idOf(name)}`,
            title: name,
            blocks: blocksOf(words),
          })),
        };
      }),
      text,
    };
  });
}

/** "0.10.0" comes after "0.9.1". */
export function isLater(version: string, than: string): boolean {
  const [a, b] = [version, than].map((each) => each.split(".").map(Number));
  for (const at of [0, 1, 2]) {
    const more = (a?.[at] ?? 0) - (b?.[at] ?? 0);
    if (more !== 0) return more > 0;
  }
  return false;
}

let known: readonly Release[] | undefined;

/**
 * Every version that people can install, the newest first. One is in the changelog from the hour that it
 * is made, and here from the first deploy after npm has it.
 */
export function releases(): Release[] {
  known ??= releasesIn(
    readRepo("packages/ui/CHANGELOG.md"),
    JSON.parse(readRepo("scripts/release/days.json")),
  );
  return known.filter(({ version }) => !isLater(version, npmVersion()));
}

/** "26 December 2026" */
export const inWords = (day: string): string =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

/** How many changes a part names, with those of its groups. */
export const changesIn = ({ blocks, groups }: Part): number =>
  [blocks, ...groups.map((group) => group.blocks)]
    .flat()
    .reduce((sum, block) => sum + (block.kind === "list" ? block.items.length : 0), 0);

/** Its words alone. */
export const plain = (words: readonly Inline[]): string =>
  words
    .map((word) => {
      if (typeof word === "string") return word;
      if ("code" in word) return word.code;
      return plain("strong" in word ? word.strong : word.words);
    })
    .join("");
