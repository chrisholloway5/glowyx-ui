/** What the docs site needs to work at the address it is deployed to, and not only on this machine. */
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

interface SiteSettings {
  basePath: string;
  registryBaseUrl: string;
}

/** Reads the two settings, and throws when one of them is missing or doesn't fit the other. */
export function siteSettings(env: Record<string, string | undefined>): SiteSettings {
  const basePath = env.DOCS_BASE_PATH || "";
  if (basePath && !env.REGISTRY_BASE_URL) {
    throw new Error(
      `DOCS_BASE_PATH is ${basePath}, but REGISTRY_BASE_URL isn't set: the registry would point to localhost`,
    );
  }
  const registryBaseUrl = env.REGISTRY_BASE_URL || "http://localhost:4320";
  // The site serves its own registry, so both lie under the same path.
  const registryPath = new URL(registryBaseUrl).pathname.replace(/\/$/, "");
  if (registryPath !== basePath) {
    throw new Error(
      `REGISTRY_BASE_URL is ${registryBaseUrl}, but DOCS_BASE_PATH is "${basePath}": the address must end in the base path`,
    );
  }
  return { basePath, registryBaseUrl };
}

/**
 * One line per link or file outside the base path, and per registry item that points to localhost.
 * `madeUp` gives the addresses that the examples on a page may hold (made-up-links.ts).
 */
export async function siteProblems(
  out: string,
  basePath: string,
  madeUp: (page: string) => readonly RegExp[] = () => [],
): Promise<string[]> {
  if (!basePath) return [];
  const paths = (await readdir(out, { recursive: true })).map((path) => path.replaceAll("\\", "/"));
  const problems = new Set<string>();
  for (const path of paths.sort()) {
    if (path.endsWith(".html")) {
      const html = await readFile(join(out, path), "utf8");
      const allowed = madeUp(path);
      // Only what stands in a tag: code on show may hold src="/sea.mp3" as its text.
      for (const [tag] of html.matchAll(/<[a-z][^<>]*>/gi)) {
        // "/…" but not "//…", which is another site.
        for (const [, target = ""] of tag.matchAll(/\s(?:href|src)="(\/(?!\/)[^"]*)"/g)) {
          if (`${target.replace(/[?#].*/, "")}/`.startsWith(`${basePath}/`)) continue;
          if (allowed.some((address) => address.test(target))) continue;
          problems.add(`${path} points to ${target}, outside ${basePath}`);
        }
      }
    } else if (/^r\/.+\.json$/.test(path)) {
      const item = await readFile(join(out, path), "utf8");
      if (item.includes("localhost")) problems.add(`${path} points to localhost`);
    }
  }
  return [...problems];
}
