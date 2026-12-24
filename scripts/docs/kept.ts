/**
 * Keeps what took long to work out, by the text it came from, in node_modules/.cache/glowyx-code. In CI
 * a cache brings the folder back, so that a build only works on the files that changed.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { repo } from "../items/load.ts";

export const CACHE = join(repo, "node_modules", ".cache", "glowyx-code");

export interface Kept {
  /** What was made from this text before, or now. `how` names the way: a new one makes everything again. */
  of(how: string, text: string, make: () => Promise<string>): Promise<string>;
  /** Removes what nobody asked for. For a run over everything. */
  prune(): void;
}

export function keptIn(folder = CACHE): Kept {
  const asked = new Set<string>();
  mkdirSync(folder, { recursive: true });
  const there = new Set(readdirSync(folder));
  return {
    async of(how, text, make) {
      const name = createHash("sha256").update(`${how}\n${text}`).digest("hex").slice(0, 32);
      asked.add(name);
      if (there.has(name)) return readFileSync(join(folder, name), "utf8");
      const made = await make();
      writeFileSync(join(folder, name), made);
      return made;
    },
    prune() {
      for (const name of there) if (!asked.has(name)) rmSync(join(folder, name));
    },
  };
}
