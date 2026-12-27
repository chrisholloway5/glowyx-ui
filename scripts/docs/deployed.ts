/** What the docs site needs to work at the addresses it is deployed to, and not only on this machine. */
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fetchesData } from "./data-once.ts";
import { decoded, withoutScripts } from "./html.ts";

export interface SiteSettings {
  basePath: string;
  registryBaseUrl: string;
  /** A build to look at on this machine, which may point anywhere on it. */
  local: boolean;
}

/**
 * Reads the two settings, and throws when one of them is missing or doesn't fit the other, or the
 * address that the pages say they are at: `site`, which is SITE_URL.
 */
export function siteSettings(env: Record<string, string | undefined>, site: string): SiteSettings {
  const basePath = env.DOCS_BASE_PATH || "";
  if (basePath && !env.REGISTRY_BASE_URL) {
    throw new Error(
      `DOCS_BASE_PATH is ${basePath}, but REGISTRY_BASE_URL isn't set: the registry would point to localhost`,
    );
  }
  const registryBaseUrl = env.REGISTRY_BASE_URL || "http://localhost:4320";
  const { hostname, pathname } = new URL(registryBaseUrl);
  // The site serves its own registry, so both lie under the same path.
  if (pathname.replace(/\/$/, "") !== basePath) {
    throw new Error(
      `REGISTRY_BASE_URL is ${registryBaseUrl}, but DOCS_BASE_PATH is "${basePath}": the address must end in the base path`,
    );
  }
  const local = hostname === "localhost" || hostname === "127.0.0.1";
  if (!local && registryBaseUrl.replace(/\/$/, "") !== site) {
    throw new Error(
      `REGISTRY_BASE_URL is ${registryBaseUrl}, but SITE_URL in src/content/site.ts is ${site}`,
    );
  }
  return { basePath, registryBaseUrl, local };
}

/** What a page loads by itself, by tag: an address on another host tells that host who reads the page. */
const LOADS: Readonly<Record<string, string>> = {
  script: "src",
  img: "src",
  iframe: "src",
  video: "src",
  audio: "src",
  source: "src",
  embed: "src",
  link: "href",
};
/** Links in a page's head that nothing is loaded for. */
const SAYS_ONLY = /\srel="(?:canonical|alternate|author|license|me|next|prev|help|search)"/i;

function safely(address: string): string {
  try {
    return decodeURIComponent(address);
  } catch {
    return address;
  }
}

/**
 * What one page holds, as its tags say it: code on show may hold `src="/sea.mp3"` as its text. `ours` are the
 * other addresses of the site, whose files count as its own. `data` is what React wakes the page up with, where
 * the page fetches it (data-once.ts).
 */
function readPage(html: string, data: string, ours: readonly string[]) {
  const targets = new Set<string>();
  const others = new Set<string>();
  const ids = new Set<string>();
  // Code that is fetched when it first shows (site/code/late-code.tsx) stands in the router's copy.
  const code = new Set(
    `${html}\n${data}`.match(/\/code\/(?:ours|copied)\/[^"\\]+\.json#[^"\\]+(?=\\?")/g),
  );
  // The second copy of a page's content, for the router, holds nothing new.
  for (const [tag, name = ""] of withoutScripts(html).matchAll(/<([a-z][\w-]*)[^<>]*>/gi)) {
    for (const [, key, value = ""] of tag.matchAll(/\s(id|href|src)="([^"]*)"/g)) {
      if (key === "id") {
        ids.add(decoded(value));
      } else if (
        /^(?:\/(?!\/)|#)/.test(value) ||
        ours.some((url) => `${value}/`.startsWith(`${url}/`))
      ) {
        targets.add(decoded(value));
      } else if (key === LOADS[name.toLowerCase()] && /^(?:https?:)?\/\//i.test(value)) {
        if (!SAYS_ONLY.test(tag)) others.add(decoded(value));
      }
    }
  }
  const [, title = ""] = /<title>([^<]*)<\/title>/i.exec(html) ?? [];
  return {
    targets,
    others,
    ids,
    code,
    title: decoded(title),
    leadsOn: /http-equiv="refresh"/i.test(html),
  };
}

/** The page that a missing address gets, under each name that Next.js gives it. */
const isMissing = (path: string) => /^(?:404|_not-found)(?:\.html|\/)/.test(path);

/** The file that GitHub Pages answers an address with, which starts after the base path. */
function answerTo(address: string, files: ReadonlySet<string>): string | undefined {
  const path = safely(address).replace(/^\//, "");
  if (path === "" || path.endsWith("/"))
    return [`${path}index.html`].find((file) => files.has(file));
  return [path, `${path}.html`, `${path}/index.html`].find((file) => files.has(file));
}

/** Everything in a folder, with forward strokes and in order. */
const pathsIn = async (folder: string) =>
  (await readdir(folder, { recursive: true })).map((path) => path.replaceAll("\\", "/")).sort();

/**
 * One line for each address outside the base path, each page or part of a page that something points
 * to and that isn't there, each file of code that a page fetches and nobody wrote, each file from
 * another host, each title that two pages have, and each registry item that points to localhost.
 * `madeUp` gives the addresses that the examples on a page may hold (made-up-links.ts), and `others` the
 * parts of the site that stand elsewhere (other-addresses.ts), whose pages are read like ours.
 */
export async function siteProblems(
  out: string,
  { basePath, local }: Pick<SiteSettings, "basePath" | "local">,
  madeUp: (page: string) => readonly RegExp[] = () => [],
  others: readonly { url: string; out: string }[] = [],
): Promise<string[]> {
  const paths = await pathsIn(out);
  const home = { url: "", out, files: new Set(paths) };
  const elsewhere = await Promise.all(
    others.map(async (other) => ({ ...other, files: new Set(await pathsIn(other.out)) })),
  );
  const ours = others.map(({ url }) => url);
  /** A file by its address: "docs/index.html", or "https://live.example.com/fonts/a.css". */
  const nameOf = (url: string, path: string) => (url ? `${url}/${path}` : path);
  const problems: string[] = [];
  /** By what is wrong, the pages where it is: a mistake in the sidebar is one, on every page. */
  const wrong = new Map<string, string[]>();
  const note = (path: string, what: string) => wrong.set(what, [...(wrong.get(what) ?? []), path]);
  const ids = new Map<string, ReadonlySet<string>>();
  const titles = new Map<string, string>();
  /** Links to a part of a page, which are looked at when every page has been read. */
  const parts: { path: string; target: string; page: string; part: string }[] = [];

  /** The file that a link leads to, or `undefined` with a note of what is wrong. */
  const follow = (
    from: typeof home,
    path: string,
    target: string,
    allowed: boolean,
  ): string | undefined => {
    const [whole = ""] = target.split(/[?#]/);
    if (!whole) return path;
    const named = elsewhere.find(({ url }) => `${whole}/`.startsWith(`${url}/`));
    const place = named ?? from;
    // Only the docs can stand below a path.
    const base = place.url ? "" : basePath;
    const address = named ? whole.slice(named.url.length) || "/" : whole;
    const inside = `${address}/`.startsWith(`${base}/`);
    const answer = inside ? answerTo(address.slice(base.length), place.files) : undefined;
    if (!answer && !allowed) {
      note(path, `${target}, ${inside ? "which isn't there" : `outside ${base}`}`);
    }
    return answer && nameOf(place.url, answer);
  };

  /** The names in each file of code: "/code/ours/dialog.json#dialog-basic.tsx" is one. */
  const named = new Map<string, ReadonlySet<string>>();
  const hasCode = async (code: string) => {
    const [address = "", part = ""] = code.slice(1).split("#");
    const place = [home, ...elsewhere].find(({ files }) => files.has(address));
    if (!place) return false;
    let names = named.get(address);
    if (!names) {
      names = new Set(Object.keys(JSON.parse(await readFile(join(place.out, address), "utf8"))));
      named.set(address, names);
    }
    return names.has(part);
  };

  const pages = [home, ...elsewhere].flatMap((place) =>
    [...place.files]
      .filter((file) => file.endsWith(".html"))
      .map((file) => ({ place, file, path: nameOf(place.url, file) })),
  );
  for (const { place, file, path } of pages) {
    const html = await readFile(join(place.out, file), "utf8");
    const beside = file.replace(/\.html$/, ".txt");
    const data = fetchesData(html) ? await readFile(join(place.out, beside), "utf8") : "";
    const page = readPage(html, data, ours);
    ids.set(path, page.ids);
    for (const other of page.others) problems.push(`${path} loads ${other} from another host`);
    for (const code of page.code)
      if (!(await hasCode(code))) note(path, `${code}, which isn't there`);
    if (!page.leadsOn && !isMissing(file)) {
      const twin = titles.get(page.title);
      if (!page.title) problems.push(`${path} has no title`);
      else if (twin) problems.push(`${path} has the title of ${twin}: ${page.title}`);
      else titles.set(page.title, path);
    }
    const patterns = madeUp(file);
    for (const target of page.targets) {
      // The top of the page, wherever it is.
      if (target === "#" || target === "#top") continue;
      const allowed = patterns.some((address) => address.test(target));
      const answer = follow(place, path, target, allowed);
      const [, part] = target.split("#");
      if (part && !allowed && answer?.endsWith(".html")) {
        parts.push({ path, target, page: answer, part });
      }
    }
  }
  for (const { path, target, page, part } of parts) {
    const there = ids.get(page);
    if (there?.has(part) || there?.has(safely(part))) continue;
    note(path, `${target}, but that page has no such part`);
  }
  for (const [what, [first, ...more]] of wrong) {
    const who = more.length > 0 ? `${first} and ${more.length} more point` : `${first} points`;
    problems.push(`${who} to ${what}`);
  }

  if (!local) {
    for (const path of paths.filter((path) => /^r\/.+\.json$/.test(path))) {
      const item = await readFile(join(out, path), "utf8");
      // Its code may speak of "localhost:3000". An address begins with a scheme.
      if (item.includes("://localhost")) problems.push(`${path} points to localhost`);
    }
  }
  return problems;
}
