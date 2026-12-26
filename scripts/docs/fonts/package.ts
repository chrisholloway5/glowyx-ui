import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { gunzipSync } from "node:zlib";
import { repo } from "../../items/load.ts";

const REGISTRY = "https://registry.npmjs.org";
/** Where the packages' files stay between two builds. CI keeps it. */
export const CACHE = join(repo, "node_modules", ".cache", "glowyx-fonts");

export interface Pinned {
  version: string;
  /** The checksum that npm gives the package. */
  integrity: string;
}

/** The registry has bad moments too. */
async function get(url: string): Promise<Buffer> {
  for (let attempt = 1; ; attempt++) {
    try {
      const answer = await fetch(url, { signal: AbortSignal.timeout(120_000) });
      if (answer.ok) return Buffer.from(await answer.arrayBuffer());
      if (answer.status < 500 && answer.status !== 429) attempt = Number.POSITIVE_INFINITY;
      throw new Error(`${url} answers ${answer.status}`);
    } catch (error) {
      if (attempt >= 5) throw error;
      await new Promise((done) => setTimeout(done, 1000 * 2 ** attempt));
    }
  }
}

/** The newest version of a package. */
export async function newest(name: string): Promise<Pinned> {
  const { version, dist } = JSON.parse((await get(`${REGISTRY}/${name}/latest`)).toString("utf8"));
  return { version, integrity: dist.integrity };
}

/** The files of an npm package, whose names all begin with "package/". */
export function filesInTar(tar: Buffer): Map<string, Buffer> {
  const files = new Map<string, Buffer>();
  const text = (from: number, length: number) =>
    tar.toString("utf8", from, from + length).replace(/\0[\s\S]*$/, "");
  for (let at = 0; at + 512 <= tar.length && tar[at] !== 0; ) {
    // Never below 0, or a broken file would be read for ever.
    const size = Math.max(0, Number.parseInt(text(at + 124, 12).trim(), 8));
    const type = text(at + 156, 1);
    const folder = text(at + 345, 155);
    const name = `${folder ? `${folder}/` : ""}${text(at, 100)}`;
    if (type === "0" || type === "")
      files.set(name.replace(/^[^/]+\//, ""), tar.subarray(at + 512, at + 512 + size));
    at += 512 + Math.ceil(size / 512) * 512;
  }
  return files;
}

async function download(
  name: string,
  { version, integrity }: Pinned,
): Promise<Map<string, Buffer>> {
  const short = name.replace(/^.*\//, "");
  const packed = await get(`${REGISTRY}/${name}/-/${short}-${version}.tgz`);
  const [kind = "", sum] = integrity.split("-");
  if (createHash(kind).update(packed).digest("base64") !== sum)
    throw new Error(`${name}@${version} isn't the package that font-files.json names`);
  return filesInTar(gunzipSync(packed));
}

/** A fixed version of an npm package, of which only the files that were asked for stay on the disk. */
export function openPackage(name: string, pinned: Pinned, cache = CACHE) {
  const folder = join(cache, `${name.replace("/", "+")}@${pinned.version}`);
  let files: Promise<Map<string, Buffer>> | undefined;
  return async (path: string): Promise<Buffer> => {
    const kept = join(folder, path);
    if (existsSync(kept)) return readFileSync(kept);
    files ??= download(name, pinned);
    const content = (await files).get(path);
    if (!content) throw new Error(`${name}@${pinned.version} has no ${path}`);
    mkdirSync(dirname(kept), { recursive: true });
    // Whole or not at all: a build may be stopped at any moment.
    const half = `${kept}.${process.pid}`;
    writeFileSync(half, content);
    try {
      renameSync(half, kept);
    } catch {
      // Another build was quicker.
      rmSync(half, { force: true });
    }
    return content;
  };
}
