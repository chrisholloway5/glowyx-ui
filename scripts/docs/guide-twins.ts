/**
 * Writes the Markdown of the guides beside their pages: out/docs/<guide>/index.md. A guide is written
 * in components, not in data, so its Markdown is read from the page that the build made of it.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { fence } from "../../apps/docs/src/content/markdown.ts";
import { allPages, type SitePage } from "../../apps/docs/src/content/pages.ts";
import { SITE_URL } from "../../apps/docs/src/content/site.ts";
import { hasTwin, twinUrl } from "../../apps/docs/src/content/twins.ts";
import { loadItems } from "../items/load.ts";

/** What says nothing outside the page: ways through it, controls, drawings. */
const LEFT_OUT = [
  "nav, footer, script, style, template, svg, button, input, select, textarea, canvas, video, iframe",
  "[aria-hidden=true], [role=tablist], [role=status], [data-needs-script], [data-slot=button]",
].join(", ");
const BLOCKS =
  /^(?:address|article|aside|blockquote|dd|details|div|dl|dt|figcaption|figure|h[1-6]|header|hr|li|main|ol|p|pre|section|summary|table|ul)$/;

interface Place {
  /** The page itself, for links that begin at it. */
  url: string;
  twins: ReadonlySet<string>;
}

const tagOf = (node: Node) => (node.nodeType === 1 ? (node as Element).tagName.toLowerCase() : "");
const squeeze = (text: string) => text.replace(/\s+/g, " ").trim();
const code = (text: string) => (text.includes("`") ? `\`\` ${text} \`\`` : `\`${text}\``);

/** A link that works from anywhere: to the Markdown of a page of ours, unless it names a part of it. */
function addressOf(href: string, { url, twins }: Place): string {
  const root = new URL(SITE_URL);
  // A build for the root of a host writes "/docs/…" without the path that the site is deployed under.
  const own = href.startsWith("/") && !href.startsWith(`${root.pathname}/`);
  const whole = new URL(own ? `${root.pathname}${href}` : href, url);
  if (whole.origin !== root.origin || !whole.pathname.startsWith(`${root.pathname}/`)) return href;
  const path = whole.pathname.slice(root.pathname.length);
  return !whole.hash && twins.has(path) ? twinUrl(path) : whole.href;
}

/** Whether something in here begins a line of its own. */
const holdsBlocks = (element: Element): boolean =>
  [...element.children].some((child) => BLOCKS.test(tagOf(child)) || holdsBlocks(child));

/** Text with its links and code, on one line. */
function inline(node: Node, place: Place): string {
  if (node.nodeType === 3) return node.textContent ?? "";
  if (node.nodeType !== 1) return "";
  const element = node as Element;
  const inner = () => [...element.childNodes].map((child) => inline(child, place)).join("");
  switch (tagOf(element)) {
    case "code":
    case "kbd":
      return code(element.textContent ?? "");
    case "a": {
      const text = squeeze(inner());
      return text && `[${text}](${addressOf(element.getAttribute("href") ?? "", place)})`;
    }
    case "strong":
    case "b":
      return `**${squeeze(inner())}**`;
    case "em":
    case "i":
      return `*${squeeze(inner())}*`;
    case "br":
      return " ";
    // It opens a list that is part of the sentence. Here nothing has to be opened.
    case "summary":
      return "";
    default:
      return inner();
  }
}

/** Puts blocks behind the mark of a list, with every line but the first moved in under it. */
const item = (mark: string, blocks: readonly string[]) =>
  `${mark} ${blocks.join("\n\n").replace(/\n(?=.)/g, `\n${" ".repeat(mark.length + 1)}`)}`;

/** Guesses what a block of code is written in, for a reader that colours it. */
function langOf(text: string, title = ""): string {
  const [, ending] = /\.(tsx?|css|json|html|mjs)$/.exec(title) ?? [];
  if (ending) return ending === "mjs" ? "js" : ending;
  if (/^(?:npm|npx|pnpm|yarn|bun|git|cd|node)\s/.test(text)) return "bash";
  if (/^\s*[{[]\s*"/.test(text)) return "json";
  if (
    /^\s*(?:@[a-z]|\/\*|[.:#[\w-][^\n;()]*\{\n)/.test(text) &&
    !/^(?:export|function|import)/.test(text)
  )
    return "css";
  if (/^\s*<!?(?:doctype|html|script|link|meta)\b/i.test(text)) return "html";
  return /[;<]|=>/.test(text) && !/^[\w-]+: /.test(text) ? "tsx" : "text";
}

function table(element: Element, place: Place): string {
  const rows = [...element.querySelectorAll("tr")].map((row) =>
    [...row.children].map((cell) =>
      squeeze(blocksOf(cell, place).join(" ")).replaceAll("|", "\\|"),
    ),
  );
  const [head = [], ...body] = rows;
  return [head, head.map(() => "---"), ...body].map((row) => `| ${row.join(" | ")} |`).join("\n");
}

function list(element: Element, place: Place): string[] {
  const items = [...element.children].map((child) => blocksOf(child, place));
  // Steps, each with a heading of its own: they are parts of the page.
  if ([...element.children].some((child) => child.querySelector("h2, h3, h4"))) return items.flat();
  const marks = items.map((_, at) => (tagOf(element) === "ol" ? `${at + 1}.` : "-"));
  const written = items.flatMap((blocks, at) =>
    blocks.length > 0 ? [item(marks[at] ?? "-", blocks)] : [],
  );
  return [written.join(written.some((each) => each.includes("\n\n")) ? "\n\n" : "\n")];
}

/** A line for each term, with what is said of it. */
function terms(element: Element, place: Place): string[] {
  const lines: { term: string; said: string[] }[] = [];
  for (const part of element.querySelectorAll("dt, dd")) {
    const text = blocksOf(part, place).join(" ");
    if (tagOf(part) === "dt") lines.push({ term: text, said: [] });
    else if (text) lines.at(-1)?.said.push(text);
  }
  return [lines.map(({ term, said }) => `- ${term}: ${said.join(", ")}`).join("\n")];
}

/** What is drawn on the page to be looked at or tried: pieces at work, and pictures of them. */
const DRAWN = "[inert], [data-slot]:not([data-slot^=table], [data-slot^=tabs])";
/** What isn't a scene, but a part of the text that has a piece in it, such as code with its Copy button. */
const TEXT = "h2, h3, pre, code, table";
const ON_THE_PAGE = "(The page shows it here.)";

/** Puts a word in the place of each scene, so that the sentence before it doesn't lead to nothing. */
function replaceScenes(main: Element, document: Document): void {
  for (const part of main.querySelectorAll(DRAWN)) {
    if (!main.contains(part)) continue;
    let scene = part;
    while (
      scene.parentElement &&
      !scene.parentElement.matches("main, section[aria-labelledby], li, [role=tabpanel]") &&
      !scene.parentElement.querySelector(TEXT)
    )
      scene = scene.parentElement;
    if (scene.parentElement?.matches("figure, a, p, li") || scene.querySelector(TEXT)) continue;
    // A button beside code: its Copy button, which goes with the other controls.
    if (scene.matches("button")) continue;
    scene.replaceWith(Object.assign(document.createElement("p"), { textContent: ON_THE_PAGE }));
  }
}

function block(element: Element, place: Place): string[] {
  const tag = tagOf(element);
  const text = () => squeeze(inline(element, place));
  if (/^h[1-6]$/.test(tag)) return [`${"#".repeat(Number(tag[1]))} ${text()}`];
  if (tag === "ul" || tag === "ol") return list(element, place);
  if (tag === "table") return [table(element, place)];
  if (tag === "hr") return [];
  if (tag === "dl") return terms(element, place);
  if (tag === "summary") return [`**${text()}**`];
  if (tag === "blockquote") return [blocksOf(element, place).join("\n\n").replace(/^/gm, "> ")];
  if (tag === "figcaption") return [`${text()}:`];
  if (tag === "pre") {
    const title = element.closest("figure")?.querySelector("figcaption")?.textContent ?? "";
    const source = element.textContent ?? "";
    return [fence(langOf(source, title), source)];
  }
  return blocksOf(element, place);
}

/** What stands in an element, block by block. */
function blocksOf(element: Element, place: Place): string[] {
  // One line to run, in a box of its own.
  const [only, ...others] = [...element.children].filter((child) => child.textContent);
  if (tagOf(element) === "div" && only && others.length === 0 && tagOf(only) === "code") {
    const source = only.textContent ?? "";
    if (source === element.textContent) return [fence(langOf(source), source)];
  }
  const blocks: string[] = [];
  let line = "";
  const end = () => {
    if (squeeze(line)) blocks.push(squeeze(line));
    line = "";
  };
  for (const child of element.childNodes) {
    const tag = tagOf(child);
    // A list that opens inside a sentence is a part of it.
    const part = tag === "details" && squeeze(line) !== "";
    if (!part && (BLOCKS.test(tag) || (tag !== "" && holdsBlocks(child as Element)))) {
      end();
      blocks.push(...block(child as Element, place));
    } else line += inline(child, place);
  }
  end();
  return blocks;
}

/** A finished page of text as Markdown. */
export function pageMarkdown(
  html: string,
  path: SitePage["path"],
  twins: ReadonlySet<string>,
): string {
  const { document } = new JSDOM(html).window;
  const main = document.querySelector("main");
  if (!main) throw new Error(`${path} has no main`);
  // Every panel is in the page, each under the name of its tab.
  for (const panel of main.querySelectorAll("[role=tabpanel]")) {
    const tab = document.getElementById(panel.getAttribute("aria-labelledby") ?? "");
    const name = document.createElement("p");
    name.append(Object.assign(document.createElement("strong"), { textContent: tab?.textContent }));
    if (tab?.textContent) panel.prepend(name);
  }
  replaceScenes(main, document);
  for (const element of main.querySelectorAll(LEFT_OUT)) element.remove();
  const url = `${SITE_URL}${path}`;
  const [title = "", ...rest] = blocksOf(main, { url, twins });
  if (!title.startsWith("# ") || rest.length === 0)
    throw new Error(`${path} has no title or no text`);
  const [lead = "", ...text] = rest;
  return `${[title, lead, `- Page: ${url}`, ...text].join("\n\n")}\n`;
}

/** Writes the Markdown of every guide in a finished export. Returns how many there are. */
export async function guideTwins(out: string): Promise<number> {
  const pages = allPages(await loadItems()).filter((page) => !page.soon && hasTwin(page));
  const twins = new Set<string>(pages.map(({ path }) => path));
  const guides = pages.filter(({ group }) => group === "guides");
  for (const { path } of guides) {
    const folder = join(out, path);
    const file = join(folder, "index.html");
    if (!existsSync(file)) throw new Error(`${path} isn't in ${out}`);
    writeFileSync(join(folder, "index.md"), pageMarkdown(readFileSync(file, "utf8"), path, twins));
  }
  return guides.length;
}
