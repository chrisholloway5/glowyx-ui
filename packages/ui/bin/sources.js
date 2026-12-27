/**
 * Which files of the package an app uses, written down for Tailwind CSS: its stylesheet then holds the
 * classes of those pieces and no others. No dependency and no build: npm runs this file as it is.
 */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, isAbsolute, join, posix, relative, resolve } from "node:path";

const PACKAGE = "glowyx-ui";
const HEAD = `/*
 * Written by \`${PACKAGE} sources\`: the files of ${PACKAGE} whose classes Tailwind CSS puts into this
 * app's stylesheet. Run the command again instead of changing it.
 */
`;

const CODE = /\.(?:[cm]?[jt]sx?|mdx?|astro)$/;
/** In the app's own folder these hold what a build made. Deeper down such a name can be a page's address. */
const NOT_READ = new Set(["dist", "build", "out", "public", "coverage"]);

/**
 * @typedef {object} Uses What a file, or an app, takes from the package.
 * @property {Set<string>} names By name, from the package itself. Names of types may be among them.
 * @property {Set<string>} paths From a path of its own: "button" for "glowyx-ui/button".
 * @property {boolean} whole Set when it takes all there is, as `import *` does.
 */

/** @returns {Uses} */
const nothing = () => ({ names: new Set(), paths: new Set(), whole: false });

/**
 * What a file imports from the package or passes on. It looks for words and doesn't know the language, so
 * an import that it can't read counts as all there is: a class too many does no harm, one too few does.
 * @param {string} code
 * @returns {Uses}
 */
export function usesOf(code) {
  const uses = nothing();
  for (let at = code.indexOf(PACKAGE); at >= 0; at = code.indexOf(PACKAGE, at + 1)) {
    const quote = code[at - 1] ?? "";
    const end = code.indexOf(quote, at);
    if (!/["'`]/.test(quote) || end < 0) continue;
    const path = code.slice(at + PACKAGE.length, end);
    if (path !== "" && !/^\/[\w./-]+$/.test(path)) continue;

    const [before, how] = lastWord(code.slice(0, at - 1));
    // A readme sets the name so in a sentence: "from `glowyx-ui`". An import has quotation marks there.
    if (!how || (how === "from" && quote === "`")) continue;
    if (path) uses.paths.add(path.slice(1));
    else if (how === "from") addNames(uses, before);
    // What a call gives can go anywhere from there. In a comment, the word before may be another one.
    else if (how !== "import" || inComment(before)) uses.whole = true;
  }
  return uses;
}

/**
 * Whether `code` ends in a `//` comment. The `//` of an address doesn't begin one.
 * @param {string} code
 */
const inComment = (code) => /(?<!:)\/\//.test(code.slice(code.lastIndexOf("\n") + 1));

/**
 * The word at the end of `code` that makes an import of what follows, and the code before it. Comments may
 * stand behind the word. Each is taken off only while there is no such word, as `//` is in addresses too.
 * @param {string} code
 * @returns {[before: string, word?: string]}
 */
function lastWord(code) {
  let line = code.length; // Where the last line that has ended begins: only there can a `//` comment end.
  for (let rest = code; ; ) {
    const text = rest.trimEnd();
    const word = text.slice(-20).match(/\b(?:from|import|(?:import|require)\s*\()$/)?.[0];
    if (word) return [text.slice(0, -word.length), word];
    if (rest.includes("\n", text.length)) line = text.lastIndexOf("\n") + 1;
    const block = text.endsWith("*/");
    const from = block ? 0 : line;
    const comment = text.slice(from).lastIndexOf(block ? "/*" : "//");
    if (comment < 0) return [text];
    rest = text.slice(0, from + comment);
  }
}

/**
 * Adds the names between the last `import` or `export` in `code` and its end.
 * @param {Uses} uses
 * @param {string} code
 */
function addNames(uses, code) {
  const word = [...code.matchAll(/\b(?:import|export)\b/g)].pop();
  const after = code.slice(word ? word.index + word[0].length : 0);
  // A comment between the names can hold the word too.
  if (!word || (after.includes("\n") && inComment(code.slice(0, word.index)))) {
    uses.whole = true;
    return;
  }
  const clause = after.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, " ").trim();
  if (/^type(?:\s+[\w$]+|\s*\{[\w$\s,]*\})$/.test(clause)) return;
  const [, list] = clause.match(/^(?:[\w$]+\s*,?\s*)?(?:\{([\w$\s,]*)\})?$/) ?? [];
  if (list === undefined && !/^[\w$]+$/.test(clause)) uses.whole = true;
  for (const each of list?.split(",") ?? []) {
    const [name = "", next = ""] = each.trim().split(/\s+/);
    if (name && (name !== "type" || !next || next === "as")) uses.names.add(name);
  }
}

/**
 * Every file with code in a folder and in those below it, but for packages and names with a dot in front.
 * @param {string} folder
 * @param {string} app
 * @param {Set<string>} [linked] The folders that links led to, read under their own path, which may be in the
 *   app. Each is read once: it may lead back to itself.
 * @returns {string[]}
 */
function codeFiles(folder, app, linked = new Set()) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (/^\.|^node_modules$/.test(entry.name) || NOT_READ.has(relative(app, path))) return [];
    let real = "";
    if (entry.isSymbolicLink()) {
      try {
        real = realpathSync(path);
      } catch {
        return []; // It leads nowhere.
      }
    }
    if (real ? statSync(real).isDirectory() : entry.isDirectory()) {
      if (linked.has(real)) return [];
      if (real) linked.add(real);
      return codeFiles(real || path, app, linked);
    }
    return CODE.test(entry.name) ? [path] : [];
  });
}

/**
 * Where the package lies for an app, as Node looks for it: from the app's folder upwards. The link that
 * pnpm and workspaces put there is taken as it is, so the path is the same on every machine.
 * @param {string} app
 * @returns {string | undefined}
 */
function findPackage(app) {
  for (let folder = app; ; folder = dirname(folder)) {
    const home = join(folder, "node_modules", PACKAGE);
    if (existsSync(join(home, "package.json"))) return home;
    if (folder === dirname(folder)) return undefined;
  }
}

/**
 * The files in `dist` that hold what an app uses, and those that they import. By path.
 * @param {string} home The package's folder.
 * @param {Pick<Uses, "names" | "paths">} uses
 * @returns {string[]}
 */
export function filesFor(home, { names, paths }) {
  const dist = join(home, "dist");
  /** @param {string} file */
  const read = (file) => readFileSync(join(dist, file), "utf8");

  /** @type {Map<string, string>} */
  const homes = new Map();
  for (const [, list = "", file = ""] of read("index.js").matchAll(
    /^export \{([^}]*)\} from "\.\/([^"]+)";$/gm,
  )) {
    for (const each of list.split(",")) homes.set(each.trim().split(/\s+/).pop() ?? "", file);
  }
  /** @type {{ exports: Record<string, string | { default: string }> }} */
  const { exports } = JSON.parse(readFileSync(join(home, "package.json"), "utf8"));

  const wanted = [...names].map((name) => homes.get(name));
  for (const path of paths) {
    const entry = exports[`./${path}`] ?? exports[`./${posix.dirname(path)}/*`];
    const target = typeof entry === "object" ? entry.default : entry;
    wanted.push(target?.replace(/^\.\/dist\//, "").replace("*", posix.basename(path)));
  }

  /** @type {Set<string>} */
  const files = new Set();
  for (const file of wanted) {
    if (!file?.endsWith(".js") || files.has(file) || !existsSync(join(dist, file))) continue;
    files.add(file);
    for (const [, path = ""] of read(file).matchAll(
      /\b(?:from|import)\s*\(?\s*"(\.\.?\/[^"]+)"/g,
    )) {
      wanted.push(posix.join(posix.dirname(file), path));
    }
  }
  // A drawing has no classes. Those of every icon are in a file that it imports.
  return [...files].filter((file) => !file.startsWith("icons/")).sort();
}

/**
 * @param {object} options
 * @param {string} options.app The app's folder.
 * @param {string} options.out The stylesheet to write.
 * @param {readonly string[] | undefined} [options.from] The folders with the app's code. Default: the app's.
 * @param {boolean | undefined} [options.all] Every piece, used or not.
 * @returns {string} What it did, in a line.
 */
export function writeSources({ app, out, from = ["."], all = false }) {
  /** @param {string} path */
  const said = (path) => relative(app, path).replaceAll("\\", "/");
  const target = resolve(app, out);
  if (!target.endsWith(".css")) {
    throw new Error(`${said(target)} isn't a stylesheet: its name has to end in .css`);
  }
  const old = existsSync(target) ? readFileSync(target, "utf8") : "";
  if (old.trim() && !old.replaceAll("\r\n", "\n").startsWith(HEAD)) {
    throw new Error(`${said(target)} is a stylesheet of yours. Name one that may be written over`);
  }
  const home = findPackage(app);
  if (!home) throw new Error(`${PACKAGE} isn't in node_modules. Install it first`);

  const uses = nothing();
  let what = "every component";
  if (all) uses.whole = true;
  else {
    for (const folder of from) {
      const root = resolve(app, folder);
      if (!existsSync(root)) throw new Error(`There is no folder ${folder}`);
      for (const file of codeFiles(root, app)) {
        const { names, paths, whole } = usesOf(readFileSync(file, "utf8"));
        for (const name of names) uses.names.add(name);
        for (const path of paths) uses.paths.add(path);
        if (whole && !uses.whole) {
          uses.whole = true;
          what += `, because ${said(file)} imports the whole package`;
        }
      }
    }
  }

  /** @type {string[]} */
  let files;
  if (uses.whole) {
    const folders = readdirSync(join(home, "dist", "components")).map(
      (name) => `components/${name}`,
    );
    files = [...folders, "hooks", "lib"].map((folder) => `${folder}/*.js`);
  } else {
    files = filesFor(home, uses);
    what = `${files.length} files`;
  }

  const way = relative(dirname(target), home).replaceAll("\\", "/");
  const place = isAbsolute(way) || way.startsWith(".") ? way : `./${way}`;
  const text = [
    `${HEAD}@source not "${place}";`,
    ...files.map((file) => `@source "${place}/dist/${file}";`),
    "",
  ].join("\n");
  if (text !== old) {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text);
  }
  return `${PACKAGE} sources: ${what}, in ${said(target)}`;
}
