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

/** Tags whole, so that code which shows `href="/team"` as text is passed by. */
const TAG = /<(\/?)([a-z][\w-]*)((?:[^>"]|"[^"]*")*)>/gi;

/** The addresses of the page's links and files. Those in a running example are of an app that isn't there. */
function targetsIn(html: string): string[] {
  const targets: string[] = [];
  /** How many elements of the example's own kind are open, itself among them. */
  let depth = 0;
  let kind = "";
  for (const [, end, name = "", attributes = ""] of html.matchAll(TAG)) {
    if (depth > 0) {
      if (name === kind) depth += end ? -1 : 1;
      continue;
    }
    if (/\sdata-example=/.test(attributes)) {
      kind = name;
      depth = 1;
      continue;
    }
    // "/…" but not "//…", which is another site.
    for (const [, target = ""] of attributes.matchAll(/\s(?:href|src)="(\/(?!\/)[^"]*)"/g)) {
      targets.push(target);
    }
  }
  return targets;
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
    // What reads like a link in the code of a file is its own.
    if (path.endsWith(".html") && !path.startsWith("code/")) {
      const html = await readFile(join(out, path), "utf8");
      for (const target of targetsIn(html)) {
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

/** One line for each file whose code a docs page fetches, and that the site doesn't have. */
export async function missingCode(out: string, basePath: string): Promise<string[]> {
  const paths = (await readdir(out, { recursive: true })).map((path) => path.replaceAll("\\", "/"));
  const there = new Set(paths);
  const problems: string[] = [];
  for (const path of paths.filter((each) => /^docs\/.*\.html$/.test(each)).sort()) {
    const html = await readFile(join(out, path), "utf8");
    const shown = html.split(` href="${basePath}/code/`).slice(1);
    for (const file of new Set(shown.map((rest) => rest.slice(0, rest.indexOf('"')))))
      if (!there.has(`code/${file}`))
        problems.push(`${path} shows code/${file}, which isn't there`);
  }
  return problems;
}
