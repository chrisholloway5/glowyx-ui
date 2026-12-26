/**
 * Builds whole templates as sites that stand below a path, each page a file: for /templates/<id>/ on our own
 * site, and for the browser tests. It works in .templates/<id>/, with the packages of this repository and
 * the package's last build, so it installs nothing.
 *   node scripts/templates/build.ts                 all of them, into .templates/site/
 *   node scripts/templates/build.ts portfolio       this one
 */
import { spawn } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { openPackage, type Pinned } from "../docs/fonts/package.ts";
import { loadLibrary } from "../items/library.ts";
import { repo } from "../items/load.ts";
import { filesIn, folderOf } from "./files.ts";

const WORK = join(repo, ".templates");
/** The sites as a server gives them: <SITE>/templates/<id>/index.html. */
export const SITE = join(WORK, "site");
export const pathOf = (id: string) => `/templates/${id}`;
/** What Next wrote for one, with the files that its site goes without. */
export const builtOf = (id: string) => join(WORK, id, ".next/server/app");

/** What a search engine reads nowhere else: a demo is no page of ours, and its own address isn't real. */
const NOINDEX = '<meta name="robots" content="noindex"/>';
/** For the root of a site of one's own. */
const NOT_BELOW_A_PATH = ["robots.txt", "sitemap.xml"];

/** The folder that holds the repository and its packages, which are links to elsewhere in some worktrees. */
function rootOfAll(): string {
  const next = realpathSync(join(repo, "node_modules", "next"));
  let folder = repo;
  while (relative(folder, next).startsWith("..")) folder = dirname(folder);
  return folder;
}

/** Its address on a host, where our site may stand below a path itself. */
const addressOf = (id: string) => `${process.env.DOCS_BASE_PATH ?? ""}${pathOf(id)}`;

/** In place of the template's own, which leaves all this to whoever puts it online. */
const config = (id: string) => `export default ${JSON.stringify({
  output: "export",
  basePath: addressOf(id),
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: { root: rootOfAll() },
  agentRules: false,
  experimental: { agentUpgrade: false },
})};
`;

/** Puts the packages of fonts that a stylesheet imports beside the template: this repository has none. */
async function addFonts(folder: string): Promise<void> {
  const pinned: Record<string, Pinned> = JSON.parse(
    readFileSync(join(repo, "scripts/docs/font-files.json"), "utf8"),
  );
  // Not only those of the pairing: a template may ask for an italic in a stylesheet of its own.
  const css = readdirSync(join(folder, "app"))
    .filter((name) => name.endsWith(".css"))
    .map((name) => readFileSync(join(folder, "app", name), "utf8"))
    .join("\n");
  for (const [, name = "", sheet = "/index.css"] of css.matchAll(
    /@import "(@fontsource[^/]*\/[^/"]+)(\/[^"]+)?"/g,
  )) {
    const version = pinned[name];
    if (!version) throw new Error(`scripts/docs/font-files.json has no ${name}`);
    const open = openPackage(name, version);
    const target = join(folder, "node_modules", name);
    const take = async (path: string) => {
      const content = await open(path);
      mkdirSync(dirname(join(target, path)), { recursive: true });
      writeFileSync(join(target, path), content);
      return content.toString("utf8");
    };
    await take("package.json");
    const rules = await take(sheet.slice(1));
    await Promise.all(
      Array.from(rules.matchAll(/url\(\.\/([^)]+)\)/g), ([, path = ""]) => take(path)),
    );
  }
}

const run = (file: string, args: readonly string[], cwd: string, env = {}) =>
  new Promise<void>((done, fail) => {
    const child = spawn(process.execPath, [join(repo, file), ...args], {
      cwd,
      env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", ...env },
    });
    let said = "";
    for (const stream of [child.stdout, child.stderr]) {
      stream.on("data", (text) => {
        said += text;
      });
    }
    child.on("error", fail);
    child.on("close", (code) =>
      code === 0 ? done() : fail(new Error(`${file} ${args.join(" ")} in ${cwd}:\n${said}`)),
    );
  });

/** Every file of a template in a folder to build it in. What an earlier build learned stays. */
export async function copyOf(id: string): Promise<string> {
  const folder = join(WORK, id);
  if (existsSync(folder)) {
    for (const name of readdirSync(folder)) {
      if (name !== ".next" && name !== "node_modules")
        rmSync(join(folder, name), { recursive: true });
    }
  }
  for (const path of filesIn(repo, folderOf(id))) {
    const target = join(folder, path.slice(folderOf(id).length));
    mkdirSync(dirname(target), { recursive: true });
    cpSync(join(repo, path), target);
  }
  await addFonts(folder);
  await run("packages/ui/bin/glowyx-ui.js", ["sources", "app/glowyx-ui.css"], folder);
  return folder;
}

/** Builds one, and gives back the folder with its pages. */
export async function buildTemplate(id: string): Promise<string> {
  const folder = await copyOf(id);
  // Next takes this one before the template's next.config.ts, which stays for the check of its types.
  writeFileSync(join(folder, "next.config.mjs"), config(id));
  await run("node_modules/next/dist/bin/next", ["build"], folder, {
    NEXT_PUBLIC_BASE_PATH: addressOf(id),
    // Next leaves out what only a server can answer, so a template with such a part says what stands in.
    NEXT_PUBLIC_WITHOUT_SERVER: "1",
  });
  // Next adds what it misses there, and would also change the file of whoever begins with the template.
  const [own, now] = [join(repo, folderOf(id)), folder].map((place) =>
    readFileSync(join(place, "tsconfig.json"), "utf8"),
  );
  if (own !== now) {
    throw new Error(`Next has changed the tsconfig.json of ${id}. The one in base/ needs:\n${now}`);
  }
  const out = join(folder, "out");
  for (const name of NOT_BELOW_A_PATH) rmSync(join(out, name), { force: true });
  for (const path of readdirSync(out, { recursive: true, encoding: "utf8" })) {
    if (!path.endsWith(".html")) continue;
    const html = readFileSync(join(out, path), "utf8");
    writeFileSync(
      join(out, path),
      html.replace(/<head[^>]*>/, (head) => `${head}${NOINDEX}`),
    );
  }
  const target = join(SITE, pathOf(id));
  rmSync(target, { recursive: true, force: true });
  mkdirSync(dirname(target), { recursive: true });
  cpSync(out, target, { recursive: true });
  return target;
}

if (import.meta.main) {
  const { items } = await loadLibrary();
  const all = items.filter(({ kind }) => kind === "template").map(({ id }) => id);
  const wanted = process.argv.slice(2);
  const unknown = wanted.filter((id) => !all.includes(id));
  if (unknown.length > 0) throw new Error(`no template is called ${unknown.join(" or ")}`);
  // One after the other: a build takes every core there is.
  for (const id of wanted.length > 0 ? wanted : all) {
    const start = performance.now();
    await buildTemplate(id);
    console.log(`${id}: built in ${((performance.now() - start) / 1000).toFixed(1)} s`);
  }
}
