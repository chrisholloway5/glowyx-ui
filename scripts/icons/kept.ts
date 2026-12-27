/**
 * What was worked out about a drawing, kept in node_modules/.cache until something changes that it
 * is made from: its file, a part it names, or one of the scripts.
 */
import { createHash } from "node:crypto";
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join } from "node:path";
import { deserialize, serialize } from "node:v8";
import { threadId } from "node:worker_threads";

const pathkit = createRequire(import.meta.url).resolve("pathkit-wasm/package.json");
/** Beside the installed packages, so that checkouts which share those share this too. */
export const keptFolder = join(dirname(realpathSync(pathkit)), "..", ".cache", "glowyx");

/** What this checkout knows of its own drawings' files. */
export const notesFile = join(
  import.meta.dirname,
  "../../node_modules/.cache/glowyx/icons-notes.bin",
);

/** A script and the scripts of its folder that it imports, whether directly or not. */
export function sourcesOf(file: string, found = new Set<string>()): Set<string> {
  if (found.has(file)) return found;
  found.add(file);
  for (const [, name] of readFileSync(file, "utf8").matchAll(/ from "\.\/([\w-]+\.ts)"/g)) {
    sourcesOf(join(dirname(file), name as string), found);
  }
  return found;
}

/** The hash of a script, of all that it imports, of PathKit and of the packages that are named. */
export function hashOfScript(file: string, packages: readonly string[] = []): string {
  const hash = createHash("sha256").update(readFileSync(pathkit));
  for (const source of [...sourcesOf(file)].sort()) {
    hash.update(`${basename(source)}\0`).update(readFileSync(source));
  }
  for (const name of packages) hash.update(`${name}\0`);
  return hash.digest("hex");
}

/** A file as it was when it was last read: its hash, and the parts that it names. */
interface Read {
  size: number;
  time: number;
  hash: string;
  parts: readonly string[];
}

/**
 * Gives the hashes of drawings: of a drawing's file and of the parts it names, and the parts those
 * name. `notes` is a file that remembers what was read, because opening ten thousand files takes
 * seconds and asking for their size and time does not.
 */
export function hashesOf(
  ids: readonly string[],
  folder: string,
  notes?: string,
): Map<string, string> {
  let before = new Map<string, Read>();
  try {
    if (notes) before = deserialize(readFileSync(notes));
  } catch {
    // There are none yet, or they are broken: every file is read.
  }
  const now = new Map<string, Read>();
  const read = (name: string): Read => {
    const known = now.get(name);
    if (known) return known;
    const file = join(folder, `${name}.json`);
    const { size, mtimeMs: time } = statSync(file, { throwIfNoEntry: false }) ?? {
      size: 0,
      mtimeMs: 0,
    };
    let one = before.get(name);
    if (one?.size !== size || one.time !== time) {
      const text = time ? readFileSync(file, "utf8") : "";
      const hash = createHash("sha256").update(text).digest("base64");
      const parts = Array.from(
        text.matchAll(/"part":\s*"([\w-]+)"/g),
        ([, part]) => part as string,
      );
      one = { size, time, hash, parts: [...new Set(parts)] };
    }
    now.set(name, one);
    return one;
  };
  const all = (name: string, found = new Set<string>()): Set<string> => {
    if (!found.has(name)) {
      found.add(name);
      for (const part of read(name).parts) all(`parts/${part}`, found);
    }
    return found;
  };
  const hashes = new Map(
    ids.map((id) => {
      const hash = createHash("sha256");
      for (const name of all(id)) hash.update(`${name}\0${read(name).hash}\0`);
      return [id, hash.digest("base64")] as const;
    }),
  );
  if (notes && [...now].some(([name, one]) => before.get(name) !== one)) {
    replace(notes, serialize(new Map([...before, ...now])));
  }
  return hashes;
}

/** Where a file is written before it gets its name. The threads of a run share its number, so each has a place of its own. */
export const asideOf = (file: string): string => `${file}.${process.pid}.${threadId}`;

/** Another run may read or write the file at this moment, so it changes in one step. Whether it did. */
function replace(file: string, content: Uint8Array): boolean {
  const own = asideOf(file);
  try {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(own, content);
    renameSync(own, file);
    return true;
  } catch {
    // Nothing is lost but time: the next run works it out again.
    rmSync(own, { force: true });
    return false;
  }
}

const WEEK = 7 * 24 * 60 * 60 * 1000;

/** Values by a drawing's id, each good for one hash. */
export class Kept<T> {
  readonly #file: string;
  #all: Map<string, { hash: string; value: T }>;
  readonly #fresh = new Map<string, { hash: string; value: T }>();

  /** `script` is the hash of what makes the values: another script has another file. */
  constructor(name: string, script: string, folder = keptFolder) {
    this.#file = join(folder, `${name}-${script.slice(0, 16)}.bin`);
    this.#all = this.#read();
  }

  #read(): Map<string, { hash: string; value: T }> {
    try {
      return deserialize(readFileSync(this.#file));
    } catch {
      // There is none yet, or it is broken: everything is worked out again.
      return new Map();
    }
  }

  get(id: string, hash: string): T | undefined {
    const one = this.#all.get(id);
    return one?.hash === hash ? one.value : undefined;
  }

  set(id: string, hash: string, value: T): void {
    this.#all.set(id, { hash, value });
    this.#fresh.set(id, { hash, value });
  }

  save(): void {
    if (this.#fresh.size === 0) return;
    // With what others have found out in the meantime.
    this.#all = new Map([...this.#read(), ...this.#fresh]);
    this.#fresh.clear();
    if (replace(this.#file, serialize(this.#all))) this.#clean();
  }

  /** Files of scripts as they were, which nobody has used for a week. */
  #clean(): void {
    const folder = dirname(this.#file);
    const own = basename(this.#file);
    const name = own.slice(0, own.lastIndexOf("-") + 1);
    for (const file of readdirSync(folder)) {
      if (!file.startsWith(name) || file === own) continue;
      const path = join(folder, file);
      if (Date.now() - statSync(path).mtimeMs > WEEK) rmSync(path, { force: true });
    }
  }
}
