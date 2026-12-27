/**
 * Splits the finished export by address. What stands elsewhere (apps/docs/src/content/addresses.ts) goes from
 * apps/docs/out into a folder of its own, such as apps/docs/out-live, with what a repository needs that GitHub
 * Pages serves as it is. A page that people may have saved leaves one behind that leads on. How the folder gets
 * online: scripts/docs/put-online.ts, and docs/addresses.md for the whole of it.
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rename, rm, rmdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { type AddressName, addresses, placeOf } from "../../apps/docs/src/content/addresses.ts";
import { GITHUB_URL, SITE_URL } from "../../apps/docs/src/content/site.ts";
import { talkScript } from "./live-talk.ts";

/** Another address of the site, and the folder with what stands there. */
export interface Place {
  name: AddressName;
  url: string;
  out: string;
}

/** Says what is in the folder, for whoever waits until it is online. */
export const STAMP = "made.txt";
/** The docs of a build to look at on this machine (scripts/docs/serve-out.ts). */
const LOCAL_DOCS = "http://127.0.0.1:4320";

const names = Object.keys(addresses) as AddressName[];
const folderOf = (out: string, name: AddressName) => `${out}-${name}`;
const isLocal = (url: string) => new URL(url).hostname === "127.0.0.1";

/**
 * The other addresses that are set. Throws when one can't work: with a path or a stroke at its end, our own, or
 * for a site that stands below a path itself, since the live templates are built for one place.
 */
export function places(
  out: string,
  set: Readonly<Record<AddressName, string>> = addresses,
  basePath = process.env.DOCS_BASE_PATH ?? "",
): Place[] {
  return names.flatMap((name) => {
    const url = set[name];
    if (!url) return [];
    const variable = `NEXT_PUBLIC_${name.toUpperCase()}_URL`;
    const whole = URL.canParse(url) ? new URL(url) : undefined;
    if (whole?.origin !== url || (whole.protocol !== "https:" && !isLocal(url)))
      throw new Error(`${variable} is ${url}, but it has to be like https://${name}.example.com`);
    if (url === new URL(SITE_URL).origin) throw new Error(`${variable} is the site's own address`);
    if (basePath) throw new Error(`${variable} is set, and DOCS_BASE_PATH too: only one can be`);
    return [{ name, url, out: folderOf(out, name) }];
  });
}

/** The folders that the last build wrote beside its export, by the name of their address. */
export const foldersBeside = (out: string): { name: AddressName; out: string }[] =>
  names
    .map((name) => ({ name, out: folderOf(out, name) }))
    .filter(({ out }) => existsSync(join(out, STAMP)));

const page = (title: string, head: string, body: string) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${title}</title>
${head}<style>:root{color-scheme:light dark}body{max-width:40rem;margin:15vh auto;padding:0 1.5rem;font:1rem/1.6 system-ui,sans-serif}</style>
</head>
<body>
${body}
</body>
</html>
`;

/** What stands where a page was: it leads on, with what followed the address too, and without script as well. */
export const leadsTo = (url: string): string =>
  page(
    "This page has moved",
    `<script>location.replace(${JSON.stringify(url)}+location.search+location.hash)</script>
<meta http-equiv="refresh" content="0;url=${url}">
`,
    `<p>This page has moved to <a href="${url}">${url}</a>.</p>`,
  );

const LIST = `${SITE_URL}/docs/templates/`;
const what = `<p>This address holds the live templates of <a href="${SITE_URL}/">Glowyx UI</a>, and fonts and files that its pages load.</p>
<p>To see the templates, open <a href="${LIST}">the list of all templates</a>.</p>`;

/** For the root of the address: its own pages, and what GitHub Pages reads. */
const rootFiles = (url: string): Readonly<Record<string, string>> => ({
  "index.html": page("Glowyx UI: live templates", "", `<h1>Glowyx UI</h1>\n${what}`),
  "404.html": page("Nothing is here", "", `<h1>Nothing is here</h1>\n${what}`),
  // Without this one, GitHub leaves out every folder that begins with a low line, such as _next.
  ".nojekyll": "",
  // GitHub writes the subdomain into this file, and each push replaces every file.
  ...(isLocal(url) ? {} : { CNAME: `${new URL(url).host}\n` }),
  "README.md": `# Built files of Glowyx UI

A part of [glowyx-ui.com](${SITE_URL}/), at an address of its own because one site on GitHub Pages holds 1 GB: ${url}

Nothing here is written by hand. Each deploy of [the docs](${GITHUB_URL}) replaces all of it, so a change belongs there.
`,
});

/** Every file below a folder, with forward strokes. */
async function filesIn(folder: string): Promise<string[]> {
  const entries = await readdir(folder, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) =>
      join(entry.parentPath, entry.name)
        .slice(join(folder).length + 1)
        .replaceAll("\\", "/"),
    )
    .sort();
}

/** Removes the folders below this one that nothing is left in. */
async function sweep(folder: string): Promise<void> {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const inside = join(folder, entry.name);
    await sweep(inside);
    if ((await readdir(inside)).length === 0) await rmdir(inside);
  }
}

/** The same for the same files, whenever they were built. */
async function stampOf(folder: string): Promise<string> {
  const sum = createHash("sha256");
  for (const path of await filesIn(folder)) {
    sum.update(`${path}\n`).update(
      createHash("sha256")
        .update(await readFile(join(folder, path)))
        .digest(),
    );
  }
  return `${sum.digest("hex")}\n`;
}

/** Splits an export, and gives how many files went to each address. What an earlier build put beside it goes. */
export async function splitOff(
  out: string,
  all: readonly Place[],
  at: (path: string) => string | undefined = placeOf,
): Promise<ReadonlyMap<string, number>> {
  for (const name of names) await rm(folderOf(out, name), { recursive: true, force: true });
  const counts = new Map<string, number>();
  if (all.length === 0) return counts;
  const files = await filesIn(out);
  for (const place of all) {
    const own = files.filter((path) => at(`/${path}`) === place.name);
    const talks = talkScript(isLocal(place.url) ? LOCAL_DOCS : SITE_URL);
    for (const path of own) {
      const target = join(place.out, path);
      await mkdir(dirname(target), { recursive: true });
      await rename(join(out, path), target);
      if (!path.endsWith(".html")) continue;
      // Last in the head: React takes the first script it finds there for the template's own.
      const html = await readFile(target, "utf8");
      await writeFile(
        target,
        html.replace("</head>", () => `${talks}</head>`),
      );
      await writeFile(join(out, path), leadsTo(`${place.url}/${path.replace(/index\.html$/, "")}`));
    }
    for (const [name, text] of Object.entries(rootFiles(place.url)))
      await writeFile(join(place.out, name), text);
    await writeFile(join(place.out, STAMP), await stampOf(place.out));
    counts.set(place.name, own.length);
  }
  await sweep(out);
  return counts;
}
