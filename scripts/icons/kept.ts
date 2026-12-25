/**
 * What was worked out about a drawing, kept in node_modules/.cache until something changes that it
 * is made from: its file, a part it names, or one of the scripts.
 */
import { createHash } from "node:crypto";
import {
  existsSync,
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

const pathkit = createRequire(import.meta.url).resolve("pathkit-wasm/package.json");
/** Beside the installed packages, so that checkouts which share those share this too. */
export const keptFolder = join(dirname(realpathSync(pathkit)), "..", ".cache", "glowyx");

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

/** Gives the hash of a drawing: of its file and of the parts it names, and the parts those name. */
export function hasher(folder: string): (id: string) => string {
  const parts = new Map<string, string>();
  const read = (file: string) => (existsSync(file) ? readFileSync(file, "utf8") : "");
  const hashOf = (text: string): string => {
    const hash = createHash("sha256").update(text);
    for (const [, name] of text.matchAll(/"part":\s*"([\w-]+)"/g)) {
      const part = name as string;
      if (!parts.has(part)) {
        // Known before it is read, so that a part which names itself comes to an end.
        parts.set(part, "");
        parts.set(part, hashOf(read(join(folder, "parts", `${part}.json`))));
      }
      hash.update(parts.get(part) as string);
    }
    return hash.digest("hex");
  };
  return (id) => hashOf(`${id}\0${read(join(folder, `${id}.json`))}`);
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

  /** Another run may read or write the file at this moment, so it changes in one step. */
  save(): void {
    if (this.#fresh.size === 0) return;
    const own = `${this.#file}.${process.pid}`;
    try {
      mkdirSync(dirname(this.#file), { recursive: true });
      // With what others have found out in the meantime.
      this.#all = new Map([...this.#read(), ...this.#fresh]);
      writeFileSync(own, serialize(this.#all));
      renameSync(own, this.#file);
      this.#fresh.clear();
      this.#clean();
    } catch {
      // Nothing is lost but time: the next run works it out again.
      rmSync(own, { force: true });
    }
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
