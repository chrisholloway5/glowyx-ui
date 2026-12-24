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
 * A site built for this machine may do both.
 */
export async function siteProblems(out: string, settings: SiteSettings): Promise<string[]> {
  const { basePath, registryBaseUrl } = settings;
  if (new URL(registryBaseUrl).hostname === "localhost") return [];
  const paths = (await readdir(out, { recursive: true })).map((path) => path.replaceAll("\\", "/"));
  const problems = new Set<string>();
  for (const path of paths.sort()) {
    if (path.endsWith(".html")) {
      const html = await readFile(join(out, path), "utf8");
      // "/…" but not "//…", which is another site.
      for (const [, target = ""] of html.matchAll(/\s(?:href|src)="(\/(?!\/)[^"]*)"/g)) {
        if (!`${target.replace(/[?#].*/, "")}/`.startsWith(`${basePath}/`)) {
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
