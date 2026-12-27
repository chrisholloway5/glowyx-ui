import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type Block, plainWords, readBlocks } from "./text";

/*
 * Reads the folders of content/ while the site is built: every file is one project, one service, one person or
 * one job. At its top, between two lines of ---, stand its facts, and below them its text:
 *
 *   ---
 *   title: 214 steps down to the beach
 *   facts:
 *   - Height | 36 m
 *   - When | September 2024 to May 2026
 *   ---
 *   The first paragraph.
 *
 * The facts are plain words: for a sign such as * or | itself, write \ before it. The name of a file without its .md is
 * its address. What is wrong is said with the file and the line, and a
 * fact that nobody asks for is wrong too: it would be a slip of the finger.
 */

/** A place in a file that the reader can't go on from. */
export class ContentError extends Error {
  constructor(file: string, line: number, what: string) {
    super(`${file}:${line}: ${what}`);
    this.name = "ContentError";
  }
}

type Fact = { line: number; text: string; rows: { line: number; text: string }[] };

/** What a number may be. */
interface Limits {
  min?: number;
  max?: number;
  isWhole?: boolean;
}

const DAY = /^\d{4}-\d\d-\d\d$/;

/** One file of a folder. Whoever reads it asks for its facts by name, and calls `end` at last. */
export class ContentFile {
  readonly id: string;
  readonly name: string;
  readonly blocks: Block[];
  /** The line on which the text begins. */
  readonly #textAt: number;
  readonly #facts = new Map<string, Fact>();
  readonly #asked = new Set<string>();

  constructor(folder: string, file: string, source: string) {
    this.id = file.replace(/\.md$/, "");
    this.name = `content/${folder}/${file}`;
    if (!/^[a-z\d]+(?:-[a-z\d]+)*$/.test(this.id))
      throw this.error(1, "a name here is an address, such as water-tower.md");
    const lines = source.replace(/^\uFEFF/, "").split(/\r\n?|\n/);
    const end = lines.indexOf("---", 1);
    if (lines[0]?.trim() !== "---" || end < 0)
      throw this.error(1, "it begins with a line of ---, its facts, and --- again");
    let last: Fact | undefined;
    for (const [at, line] of lines.slice(1, end).entries()) {
      if (!line.trim()) continue;
      const row = /^\s*-\s+(.*)$/.exec(line)?.[1];
      if (row !== undefined && last && !last.text) {
        last.rows.push({ line: at + 2, text: row });
        continue;
      }
      const [, key, text = ""] = /^([A-Za-z]\w*):\s*(.*?)\s*$/.exec(line) ?? [];
      if (!key) throw this.error(at + 2, `"name: words" or "- one | two" should stand here`);
      if (this.#facts.has(key)) throw this.error(at + 2, `"${key}" stands here a second time`);
      last = { line: at + 2, text, rows: [] };
      this.#facts.set(key, last);
    }
    this.#textAt = end + 2;
    this.blocks = readBlocks(lines.slice(end + 1), (at, what) => this.error(end + 2 + at, what));
  }

  error(line: number, what: string) {
    return new ContentError(this.name, line, what);
  }

  /** Something is wrong with a part of the text. */
  wrongIn(block: Block, what: string) {
    return this.error(this.#textAt + block.line, what);
  }

  /** Something is wrong with a fact, or it isn't there. */
  wrong(key: string, what: string) {
    return this.error(this.#facts.get(key)?.line ?? 1, `${key}: ${what}`);
  }

  #plain(key: string, line: number, text: string): string {
    const words = plainWords(text);
    if (words === undefined)
      throw this.error(line, `${key}: plain words. For a sign such as * itself write \\ before it`);
    return words;
  }

  #parts(key: string, line: number, text: string): string[] {
    return text.split(/(?<!\\)\|/).map((part) => this.#plain(key, line, part.trim()));
  }

  #line(key: string): Fact | undefined {
    this.#asked.add(key);
    const fact = this.#facts.get(key);
    if (fact?.rows.length) throw this.wrong(key, "a line of words, and no list");
    return fact?.text ? fact : undefined;
  }

  /** A fact that may be left out. */
  maybe(key: string): string | undefined {
    const fact = this.#line(key);
    return fact && this.#plain(key, fact.line, fact.text);
  }

  /** One that has parts with | between them. Without it there are none. */
  parts(key: string): string[] {
    const fact = this.#line(key);
    return fact ? this.#parts(key, fact.line, fact.text) : [];
  }

  /** Whether a fact says "yes". "true" or "Yes!" would look right and do nothing, so they are wrong. */
  is(key: string): boolean {
    const text = this.maybe(key);
    if (text !== undefined && text !== "yes" && text !== "no")
      throw this.wrong(key, `yes or no, and not "${text}"`);
    return text === "yes";
  }

  text(key: string): string {
    const text = this.maybe(key);
    if (!text) throw this.wrong(key, "it is missing");
    return text;
  }

  /** What a search engine shows of the page, which it cuts at about 160 letters. */
  description(): string {
    const text = this.text("description");
    if (text.length < 41 || text.length > 169)
      throw this.wrong("description", `41 to 169 letters, and this has ${text.length}`);
    return text;
  }

  maybeNumber(key: string, { min = 0, max = 1e9, isWhole = false }: Limits = {}) {
    const text = this.maybe(key);
    if (text === undefined) return undefined;
    const number = Number(text);
    if (!/^\d+(?:\.\d+)?$/.test(text) || (isWhole && !Number.isInteger(number)))
      throw this.wrong(key, `a number such as ${isWhole ? 21 : 16.8}, and not "${text}"`);
    if (number < min || number > max)
      throw this.wrong(key, `a number from ${min} to ${max}, and not ${text}`);
    return number;
  }

  maybeDay(key: string): string | undefined {
    const text = this.maybe(key);
    if (text === undefined) return undefined;
    // The 31st of June is written as a day and is none.
    const isDay = DAY.test(text) && new Date(`${text}T00:00Z`).toJSON()?.startsWith(text);
    if (!isDay) throw this.wrong(key, `a day such as 2026-05-22, and not "${text}"`);
    return text;
  }

  day(key: string): string {
    const day = this.maybeDay(key);
    if (!day) throw this.wrong(key, "it is missing");
    return day;
  }

  /** One of a few words. */
  oneOf<const Word extends string>(key: string, words: readonly Word[]): Word {
    const text = this.text(key);
    const word = words.find((each) => each === text);
    if (!word) throw this.wrong(key, `one of these: ${words.join(", ")}. Not "${text}"`);
    return word;
  }

  /** The rows of a list, each with as many cells as `least` to `most`. Without the list there are none. */
  rows(key: string, least = 1, most = least): string[][] {
    this.#asked.add(key);
    const fact = this.#facts.get(key);
    if (fact?.text) throw this.wrong(key, "a list, whose lines begin with -");
    return (fact?.rows ?? []).map(({ line, text }) => {
      const cells = this.#parts(key, line, text);
      if (cells.length < least || cells.length > most || !cells[0]) {
        const count = least === most ? `${least}` : `${least} to ${most}`;
        throw this.error(line, `${key}: ${count} parts with | between them`);
      }
      return cells;
    });
  }

  /** The lines of a list whose rows have one part. */
  lines(key: string): string[] {
    return this.rows(key).map(([line = ""]) => line);
  }

  /** The names of other files, set apart by commas. */
  names(key: string): string[] {
    return (this.maybe(key) ?? "")
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean);
  }

  /** Whoever has asked for all facts calls this: one that is left has a slip in its name. */
  end() {
    for (const [key, { line }] of this.#facts) {
      if (!this.#asked.has(key))
        throw this.error(line, `nobody reads "${key}". Here stand ${[...this.#asked].join(", ")}`);
    }
  }
}

/**
 * All files of a folder in content/, by their names. A folder that is empty or isn't there has none. One whose name
 * begins with _ or . is left out, so a draft can lie beside the others.
 */
export function readFolder(folder: string): ContentFile[] {
  const path = join(process.cwd(), "content", folder);
  if (!existsSync(path)) return [];
  return readdirSync(path)
    .filter((file) => file.endsWith(".md") && !/^[_.]/.test(file))
    .sort()
    .map((file) => new ContentFile(folder, file, readFileSync(join(path, file), "utf8")));
}

/** Reads a folder once for a build, and anew each time while somebody writes. */
export function kept<Value>(read: () => Value): () => Value {
  let value: { is: Value } | undefined;
  return () => {
    if (process.env.NODE_ENV !== "production") return read();
    value ??= { is: read() };
    return value.is;
  };
}
