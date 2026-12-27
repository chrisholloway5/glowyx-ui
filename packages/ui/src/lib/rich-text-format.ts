/**
 * What a rich text may hold, and the way from HTML to Lexical's nodes and back. HTML is read into
 * nodes one by one and never copied: what isn't named here doesn't exist in the text, whatever a
 * clipboard brings.
 */
import { $createCodeNode, $isCodeNode, CodeNode } from "@lexical/code-core";
import { $createLinkNode, $isLinkNode, LinkNode } from "@lexical/link";
import {
  $createListItemNode,
  $createListNode,
  $isListItemNode,
  $isListNode,
  ListItemNode,
  ListNode,
} from "@lexical/list";
import {
  $createHeadingNode,
  $createQuoteNode,
  $isHeadingNode,
  $isQuoteNode,
  HeadingNode,
  QuoteNode,
} from "@lexical/rich-text";
import {
  $create,
  $createLineBreakNode,
  $createParagraphNode,
  $createTextNode,
  $generateNodesFromRawText,
  $getRoot,
  $getSiblingCaret,
  $insertNodeToNearestRootAtCaret,
  $isDecoratorNode,
  $isElementNode,
  $isLineBreakNode,
  $isRootNode,
  $isTextNode,
  $nodesOfType,
  $parseSerializedNode,
  DecoratorNode,
  type ElementNode,
  IS_BOLD,
  IS_CODE,
  IS_ITALIC,
  IS_STRIKETHROUGH,
  IS_UNDERLINE,
  type Klass,
  type LexicalEditor,
  type LexicalNode,
  mergeRegister,
  ParagraphNode,
  type PointCaret,
  type SerializedLexicalNode,
  type TextFormatType,
  TextNode,
} from "lexical";
import { safeUrl } from "./safe-url.js";

export type RichTextMark = "bold" | "italic" | "underline" | "strike" | "code";
export type RichTextBlock = "h2" | "h3" | "bullets" | "numbers" | "quote" | "codeblock";
export type RichTextFeature = RichTextMark | RichTextBlock | "link" | "divider" | "image";

/** What each mark is called in Lexical, its bit there and its tag, from the outside in. */
export const textMarks: readonly {
  mark: RichTextMark;
  format: TextFormatType;
  bit: number;
  tag: string;
}[] = [
  { mark: "bold", format: "bold", bit: IS_BOLD, tag: "strong" },
  { mark: "italic", format: "italic", bit: IS_ITALIC, tag: "em" },
  { mark: "underline", format: "underline", bit: IS_UNDERLINE, tag: "u" },
  { mark: "strike", format: "strikethrough", bit: IS_STRIKETHROUGH, tag: "s" },
  { mark: "code", format: "code", bit: IS_CODE, tag: "code" },
];

type Allowed = ReadonlySet<RichTextFeature>;

/** An element of HTML in words. What isn't a tag is escaped. */
export interface RichTextElement {
  tag: string;
  attributes?: Readonly<Record<string, string>> | undefined;
  /** The letters in it. Without them it has what the node has in it. */
  text?: string | undefined;
}

/** A kind of node that the editor doesn't have, such as a mention, with its way from HTML and back. */
export interface RichTextAddition<Kind extends LexicalNode = LexicalNode> {
  /** Its class. */
  node: Klass<LexicalNode>;
  /** The node for an element, or `null` for one that isn't its own. It may come from any clipboard. */
  $read(element: HTMLElement): Kind | null;
  $write(node: Kind): RichTextElement;
}
type Additions = readonly RichTextAddition[];

const bitsOf = (allowed: Allowed) =>
  textMarks.reduce((bits, { mark, bit }) => (allowed.has(mark) ? bits | bit : bits), 0);

/** The address as a link may have it, or `null` for one that must stay text. */
export function linkAddress(text: string): string | null {
  const href = safeUrl(text, { schemes: ["http", "https", "mailto", "tel"] })?.href;
  // As it was written, where the only difference is the slash that a browser adds.
  return href === undefined ? null : href === `${text}/` ? text : href;
}

/** What somebody means who types "example.com" or "ines@example.com" where an address belongs. */
export function typedAddress(text: string): string | null {
  const typed = text.trim();
  // Dot by dot, so that a row of dots is read once.
  if (/^[^\s@/:]+@[^\s@/.]+(?:\.[^\s@/.]+)+$/.test(typed)) return linkAddress(`mailto:${typed}`);
  // Not "localhost:3000" and "example.com:80", whose first word only looks like a scheme.
  const bare = /^(?:localhost|[^\s/:?#.]+(?:\.[^\s/:?#.]+)+\.?)(?::\d+)?(?:[/?#]|$)/i;
  return linkAddress(bare.test(typed) ? `https://${typed}` : typed);
}

/** The address, when a text is nothing but one. */
export function pastedAddress(text: string): string | null {
  const only = text.trim();
  return /^(?:https?:\/\/|mailto:|www\.)\S+$/i.test(only) ? typedAddress(only) : null;
}

/**
 * The address of a picture. `blob:` and `data:` show one from this very page. No other `data:` than a
 * picture, and no SVG: in an `img` it can't run, but somebody may open what the text is saved with.
 */
export const pictureAddress = (text: string): string | null =>
  /^\s*data:(?!image\/(?:png|jpe?g|gif|webp|avif|bmp)[;,])/i.test(text)
    ? null
    : (safeUrl(text, { schemes: ["http", "https", "blob", "data"] })?.href ?? null);

/** A line between two parts of a text. */
export class DividerNode extends DecoratorNode<null> {
  $config() {
    return this.config("divider", { extends: DecoratorNode });
  }
  createDOM(): HTMLElement {
    const box = document.createElement("div");
    box.dataset.slot = "rich-text-divider";
    box.append(document.createElement("hr"));
    return box;
  }
  updateDOM(): false {
    return false;
  }
  isInline(): false {
    return false;
  }
  getTextContent(): string {
    return "\n";
  }
}

type SerializedPicture = SerializedLexicalNode & { src: string; alt: string };

/** A picture on a line of its own. While it is on its way, `src` shows the file from this computer. */
export class PictureNode extends DecoratorNode<null> {
  __src = "";
  __alt = "";
  __upload: string | null = null;

  $config() {
    return this.config("picture", { extends: DecoratorNode });
  }
  afterCloneFrom(from: this): void {
    super.afterCloneFrom(from);
    this.__src = from.__src;
    this.__alt = from.__alt;
    this.__upload = from.__upload;
  }
  // biome-ignore lint/suspicious/noExplicitAny: Lexical types it by the class's own form, which is this one
  updateFromJSON(from: any): this {
    const { src, alt } = from as Partial<SerializedPicture>;
    return super.updateFromJSON(from).setPicture(String(src ?? ""), String(alt ?? ""));
  }
  // biome-ignore lint/suspicious/noExplicitAny: as above
  exportJSON(): any {
    return { ...super.exportJSON(), src: this.getSrc(), alt: this.getAlt() };
  }
  getSrc(): string {
    return this.getLatest().__src;
  }
  getAlt(): string {
    return this.getLatest().__alt;
  }
  /** The name of the upload it waits for. */
  getUpload(): string | null {
    return this.getLatest().__upload;
  }
  setPicture(src: string, alt: string, upload: string | null = null): this {
    const self = this.getWritable();
    self.__src = src;
    self.__alt = alt;
    self.__upload = upload;
    return self;
  }
  createDOM(): HTMLElement {
    const box = document.createElement("div");
    box.dataset.slot = "rich-text-picture";
    const image = document.createElement("img");
    image.draggable = false;
    box.append(image);
    this.draw(box);
    return box;
  }
  updateDOM(_: unknown, box: HTMLElement): false {
    this.draw(box);
    return false;
  }
  private draw(box: HTMLElement): void {
    const image = box.firstElementChild as HTMLImageElement;
    if (image.getAttribute("src") !== this.__src) image.src = this.__src;
    image.alt = this.__alt;
    box.toggleAttribute("data-pending", this.__upload !== null);
  }
  isInline(): false {
    return false;
  }
  getTextContent(): string {
    return "\n";
  }
}

export const $createPicture = (src: string, alt: string, upload: string | null = null) =>
  $create(PictureNode).setPicture(src, alt, upload);

export const richTextNodes = [
  HeadingNode,
  QuoteNode,
  ListNode,
  ListItemNode,
  LinkNode,
  CodeNode,
  DividerNode,
  PictureNode,
];

/* Reading */

/** What has no place in a text, with everything in it. */
const unread = new Set(
  "script style title meta link base head template noscript iframe object embed svg math button select textarea input audio video canvas xml".split(
    " ",
  ),
);
const blocks = new Set(
  "address article aside blockquote body dd details dialog div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr legend li main nav ol p pre section summary table tbody tfoot thead tr ul".split(
    " ",
  ),
);
const blockInside =
  "p,div,ul,ol,table,h1,h2,h3,h4,h5,h6,blockquote,pre,section,article,figure,figcaption";

/** The marks and the link that a piece of text stands in. */
interface Run {
  bits: number;
  link: { url: string; blank: boolean } | null;
  /** Whether each space and line break is meant. */
  pre: boolean;
  /** The node of an addition around it. */
  within: ElementNode | null;
}

function runOf(element: HTMLElement, run: Run, allowed: Allowed): Run {
  const { localName: tag, style } = element;
  let { bits, link, pre } = run;
  const set = (bit: number, on: boolean) => {
    bits = on ? bits | bit : bits & ~bit;
  };
  if (/^(b|strong)$/.test(tag)) set(IS_BOLD, true);
  if (/^(i|em)$/.test(tag)) set(IS_ITALIC, true);
  if (/^(u|ins)$/.test(tag)) set(IS_UNDERLINE, true);
  if (/^(s|strike|del)$/.test(tag)) set(IS_STRIKETHROUGH, true);
  if (/^(code|kbd|samp|tt)$/.test(tag)) set(IS_CODE, true);
  if (tag === "a") {
    const url = linkAddress(element.getAttribute("href") ?? "");
    link =
      url && allowed.has("link")
        ? { url, blank: element.getAttribute("target") === "_blank" }
        : null;
  }
  // Word processors and Google Docs say it in styles, and that a <b> isn't bold too. A heading is
  // bold and a link underlined by itself: there it is only how that page looked.
  const weight = style.fontWeight;
  if (weight && !element.closest("h1,h2,h3,h4,h5,h6")) {
    set(IS_BOLD, /^bold/.test(weight) || Number(weight) >= 600);
  }
  if (style.fontStyle) set(IS_ITALIC, /^(italic|oblique)/.test(style.fontStyle));
  const line = `${style.textDecoration} ${style.textDecorationLine}`;
  if (line.includes("underline") && !element.closest("a")) set(IS_UNDERLINE, true);
  if (line.includes("line-through")) set(IS_STRIKETHROUGH, true);
  if (tag === "pre" || /^(pre|break-spaces)/.test(style.whiteSpace)) pre = true;
  else if (/^(normal|nowrap)/.test(style.whiteSpace)) pre = false;
  return { ...run, bits: bits & bitsOf(allowed), link, pre };
}

/** Word writes a list as paragraphs, each with its level, and its bullet or number as text in front. */
function wordItem(element: HTMLElement): { type: "bullet" | "number"; level: number } | null {
  const style = element.getAttribute("style") ?? "";
  const found = /mso-list:\s*l\d+(?:\s+level(\d))?/i.exec(style);
  if (!found) return null;
  const marker = [...element.querySelectorAll("span")].find(isWordMarker);
  const numbered = /^\s*\(?[\p{L}\d]+[.)]/u.test(marker?.textContent ?? "");
  return { type: numbered ? "number" : "bullet", level: Number(found[1] ?? 1) };
}
const isWordMarker = (element: Element) =>
  /mso-list:\s*ignore/i.test(element.getAttribute("style") ?? "");

/** What a browser doesn't show, or what a program put there for itself. */
const isLeftOut = (element: Element) =>
  // Those of a drawing or a formula, which may be named as those of a text are.
  !(element instanceof HTMLElement) ||
  unread.has(element.localName) ||
  element.hidden ||
  element.style.display === "none" ||
  isWordMarker(element) ||
  element.className === "Apple-interchange-newline";

/** Which heading stands for one of `level`: the text's own begin at the second. */
function headingFor(level: number, allowed: Allowed): "h2" | "h3" | null {
  const [first, second] = level < 3 ? (["h2", "h3"] as const) : (["h3", "h2"] as const);
  return allowed.has(first) ? first : allowed.has(second) ? second : null;
}

const $breakBetween = (into: ElementNode, from: ElementNode) =>
  into.append($createLineBreakNode(), ...from.getChildren());

/**
 * The blocks in `parent`. Loose text goes into blocks from `$new`: paragraphs, or what stands around
 * them, such as an item of a list.
 */
function $blocksIn(
  parent: Node,
  run: Run,
  $new: () => ElementNode,
  allowed: Allowed,
  pictures: (src: string) => boolean,
  additions: Additions,
): LexicalNode[] {
  const out: LexicalNode[] = [];
  /** The block that takes text now. */
  let open: ElementNode | null = null;
  /** The last letter in it. */
  let tail = "";
  /** The lists of a word processor that are open, from the outside in. */
  let wordLists: ListNode[] = [];
  const inside = (element: Node, run: Run, $make: () => ElementNode) =>
    $blocksIn(element, run, $make, allowed, pictures, additions);

  const close = () => {
    if (!open) return;
    // A browser shows neither the last line break nor the spaces before it.
    const end = open.getLastDescendant();
    if ($isLineBreakNode(end)) end.remove();
    const last = open.getLastDescendant();
    if ($isTextNode(last) && last.getTextContent().endsWith(" ")) {
      const text = last.getTextContent().replace(/(?<! ) +$/, "");
      if (text) last.setTextContent(text);
      else last.remove();
    }
    out.push(open);
    open = null;
    tail = "";
  };
  const line = () => {
    open ??= $new();
    return open;
  };
  /** Where letters go: into the line, or the node of an addition that is still in it. */
  const inLine = ({ within }: Run) => {
    const now = line();
    return within && now.isParentOf(within) ? within : now;
  };
  const write = (data: string, run: Run) => {
    const { bits, link, pre } = run;
    let text = pre ? data.replace(/\r\n?/g, "\n") : data.replace(/[ \t\r\n\f]+/g, " ");
    if (!pre && (tail === "" || tail === " " || tail === "\n")) text = text.replace(/^ /, "");
    if (!text) return;
    let into: ElementNode = inLine(run);
    if (link) {
      const last = into.getLastChild();
      if ($isLinkNode(last) && last.getURL() === link.url) into = last;
      else {
        const made = $createLinkNode(link.url, linkExtras(link.blank));
        into.append(made);
        into = made;
      }
    }
    for (const [i, part] of text.split("\n").entries()) {
      if (i > 0) into.append($createLineBreakNode());
      if (part) into.append($createTextNode(part.replaceAll("\t", " ")).setFormat(bits));
    }
    tail = text.slice(-1);
  };
  const add = (made: readonly LexicalNode[]) => {
    close();
    out.push(...made);
  };

  const readElement = (element: HTMLElement, outer: Run) => {
    const tag = element.localName;
    if (isLeftOut(element)) return;
    const run = runOf(element, outer, allowed);
    for (const { $read } of additions) {
      const made = $read(element);
      if (!made) continue;
      if ($isTextNode(made)) made.setFormat(run.bits);
      if (made.isInline()) {
        inLine(run).append(made);
        if ($isElementNode(made)) read(element, { ...run, within: made });
        else tail = made.getTextContent().slice(-1) || "\ufffc";
        return;
      }
      if ($isElementNode(made)) {
        for (const each of inside(element, run, $createParagraphNode)) {
          if ($isElementNode(each)) made.append(...each.getChildren());
        }
      }
      add([made]);
      return;
    }
    if (tag === "br") {
      inLine(run).append($createLineBreakNode());
      tail = "\n";
      return;
    }
    if (tag === "img") {
      const src = pictureAddress(element.getAttribute("src") ?? "");
      if (src && pictures(src)) add([$createPicture(src, element.getAttribute("alt") ?? "")]);
      return;
    }
    if (tag === "hr") {
      close();
      if (allowed.has("divider")) out.push($create(DividerNode));
      return;
    }
    const heading = /^h[1-6]$/.test(tag) ? headingFor(Number(tag[1]), allowed) : null;
    if (heading) {
      add(inside(element, run, () => $createHeadingNode(heading)));
      return;
    }
    if (tag === "blockquote" && allowed.has("quote")) {
      const quoted: LexicalNode[] = [];
      for (const made of inside(element, run, $createQuoteNode)) {
        const last = quoted.at(-1);
        if ($isQuoteNode(made) && $isQuoteNode(last)) $breakBetween(last, made);
        else quoted.push(made);
      }
      add(quoted);
      return;
    }
    if (tag === "pre" && allowed.has("codeblock")) {
      for (const br of element.querySelectorAll("br")) br.replaceWith("\n");
      for (const each of element.querySelectorAll("*")) if (isLeftOut(each)) each.remove();
      const named = element.querySelector("code[class*=language-]") ?? element;
      const code = $createCodeNode(/(?:^|\s)language-([\w+#.-]+)/.exec(named.className)?.[1]);
      const text = (element.textContent ?? "").replace(/\r\n?/g, "\n").replace(/\n$/, "");
      add([code.append(...$generateNodesFromRawText(text))]);
      return;
    }
    if (tag === "ul" || tag === "ol") {
      const type = tag === "ul" ? "bullet" : "number";
      if (allowed.has(type === "bullet" ? "bullets" : "numbers")) {
        const start = Number.parseInt(element.getAttribute("start") ?? "", 10);
        // A browser counts no further, and begins at 1 then.
        const list = $createListNode(type, Math.abs(start) < 2 ** 31 ? start : 1);
        const pictures = $fillList(list, element, (item) => inside(item, run, $createListItemNode));
        add(list.isEmpty() ? pictures : [list, ...pictures]);
        return;
      }
    }
    const word = tag === "p" ? wordItem(element) : null;
    if (word && allowed.has(word.type === "bullet" ? "bullets" : "numbers")) {
      close();
      const item = $createListItemNode();
      for (const made of inside(element, run, $createListItemNode)) {
        if ($isElementNode(made)) item.append(...made.getChildren());
      }
      // Another block has come in between.
      if (out.at(-1) !== wordLists[0]) wordLists = [];
      wordLists.length = Math.min(wordLists.length, word.level);
      if (wordLists.length === word.level && wordLists.at(-1)?.getListType() !== word.type) {
        wordLists.pop();
      }
      if (wordLists.length < word.level) {
        const list = $createListNode(word.type);
        const around = wordLists.at(-1);
        if (around) around.append($createListItemNode().append(list));
        else out.push(list);
        wordLists.push(list);
      }
      wordLists.at(-1)?.append(item);
      return;
    }
    const cell = tag === "td" || tag === "th";
    const block = cell ? element.querySelector(blockInside) !== null : blocks.has(tag);
    if (block) close();
    read(element, run);
    if (block) close();
    else if (cell) write(" ", { ...run, link: null, pre: false });
  };
  const read = (from: Node, run: Run) => {
    for (const node of from.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) write(node.nodeValue ?? "", run);
      else if (node.nodeType === Node.ELEMENT_NODE) readElement(node as HTMLElement, run);
    }
  };

  read(parent, run);
  close();
  return out;
}

/**
 * Lexical keeps a list in a list as the only child of an item after the one it belongs to. A picture
 * stands in no list: those are given back, to come after it.
 */
function $fillList(
  list: ListNode,
  element: Element,
  $read: (item: Element) => LexicalNode[],
): LexicalNode[] {
  const pictures: LexicalNode[] = [];
  // What stands in it without an item gets one: a list, as in old pages, or letters.
  const added = new Set<Element>();
  let around: Element | null = null;
  for (const child of [...element.childNodes]) {
    if ((child as Element).localName === "li") around = null;
    else {
      if (!around) {
        around = element.ownerDocument.createElement("li");
        child.before(around);
        added.add(around);
      }
      around.append(child);
    }
  }
  for (const child of element.children) {
    const made = $read(child);
    let item: ListItemNode | null = null;
    for (const each of made) {
      if ($isListNode(each)) {
        list.append($createListItemNode().append(each));
        item = null;
      } else if ($isElementNode(each)) {
        if (item) {
          $breakBetween(item, each);
          continue;
        }
        item = $isListItemNode(each) ? each : $createListItemNode().append(...each.getChildren());
        list.append(item);
      } else if (each instanceof PictureNode) pictures.push(each);
    }
    if (made.length === 0 && !added.has(child)) list.append($createListItemNode());
  }
  return pictures;
}

const linkExtras = (blank: boolean) =>
  blank ? { target: "_blank", rel: "noopener" } : { target: null, rel: null };

export interface ReadOptions {
  allowed: Allowed;
  /** Whether pictures come along, or which. Those of a page that somebody copied don't: they aren't theirs. */
  pictures: boolean | ((src: string) => boolean);
  additions?: Additions | undefined;
}

/** The nodes for a text in HTML. Runs in an update of the editor. Nothing in `html` is run or loaded. */
export function $readHtml(
  html: string,
  { allowed, pictures, additions = [] }: ReadOptions,
): LexicalNode[] {
  const { body } = new DOMParser().parseFromString(html, "text/html");
  const run: Run = { bits: 0, link: null, pre: false, within: null };
  const takes = (src: string) =>
    allowed.has("image") && (typeof pictures === "boolean" ? pictures : pictures(src));
  return $blocksIn(body, run, $createParagraphNode, allowed, takes, additions);
}

/** Whether what was copied is a part of one line, which goes in between the words. */
export const isInlineHtml = (html: string): boolean => {
  const { body } = new DOMParser().parseFromString(html, "text/html");
  return !body.querySelector([...blocks, "br"].filter((tag) => tag !== "body").join(","));
};

/**
 * The nodes for a text in Lexical's JSON. It throws for anything else: an empty editor in its place
 * would soon be saved over the text that somebody wrote.
 */
export function $readJson(json: string): LexicalNode[] {
  let children: SerializedLexicalNode[] | undefined;
  try {
    children = (JSON.parse(json) as { root?: { children?: SerializedLexicalNode[] } }).root
      ?.children;
  } catch {
    // Said below.
  }
  if (!Array.isArray(children)) {
    throw new Error(
      'Glowyx UI: the value of a RichTextEditor with format="json" isn\'t a text of Lexical.',
    );
  }
  return children.map((node) => $parseSerializedNode(node));
}

/** Puts what was read into the root. Letters that stand there by themselves get a paragraph. */
export function $appendBlocks(nodes: readonly LexicalNode[]): void {
  let line: ElementNode | null = null;
  for (const node of nodes) {
    if (($isElementNode(node) || $isDecoratorNode(node)) && !node.isInline()) {
      $getRoot().append(node);
      line = null;
    } else {
      line ??= $createParagraphNode();
      $getRoot().append(line.append(node));
    }
  }
  if (nodes.length === 0) $getRoot().append($createParagraphNode());
}

/* Writing */

const escaped = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const quoted = (text: string) => escaped(text).replaceAll('"', "&quot;");

function linkTag(link: LinkNode): string {
  const blank = link.getTarget() === "_blank" ? ' target="_blank" rel="noopener"' : "";
  return `<a href="${quoted(link.getURL())}"${blank}>`;
}

/** What an addition makes of a node of its own. */
const $own = (node: LexicalNode, additions: Additions) =>
  additions.find((each) => node instanceof each.node)?.$write(node);
const startTag = ({ tag, attributes = {} }: RichTextElement) =>
  `<${tag}${Object.entries(attributes)
    .map(([name, value]) => ` ${name}="${quoted(value)}"`)
    .join("")}>`;

/** The text in a block. Neighbours share the tags that both stand in. */
function $inline(parent: ElementNode, additions: Additions): string {
  let html = "";
  let open: string[] = [];
  let tail = "";
  /** Line breaks stand between two texts, in the tags that both have. */
  let breaks = "";
  const stand = (tags: string[]) => {
    let same = 0;
    while (same < open.length && open[same] === tags[same]) same += 1;
    for (const tag of open.slice(same).reverse()) html += `</${/[\w-]+/.exec(tag)?.[0]}>`;
    html += breaks + tags.slice(same).join("");
    breaks = "";
    open = tags;
  };
  const visit = (nodes: LexicalNode[], around: string[]) => {
    for (const node of nodes) {
      const own = $own(node, additions);
      if (own && $isElementNode(node) && own.text === undefined) {
        visit(node.getChildren(), [...around, startTag(own)]);
      } else if (own) {
        stand([...around, ...($isTextNode(node) ? marksOf(node) : [])]);
        html += `${startTag(own)}${escaped(own.text ?? "")}</${own.tag}>`;
        tail = own.text?.slice(-1) || "\ufffc";
      } else if ($isLineBreakNode(node)) {
        breaks += "<br>";
        tail = "\n";
      } else if ($isTextNode(node)) {
        stand([...around, ...marksOf(node)]);
        // HTML shows one space of several, and none where a line begins.
        const text = node.getTextContent().replaceAll("\t", " ");
        const spaced = (/^$|\s/.test(tail) ? text.replace(/^ /, "\u00a0") : text).replace(
          / {2,}/g,
          (spaces) => ` ${"\u00a0".repeat(spaces.length - 1)}`,
        );
        html += escaped(spaced).replaceAll("\u00a0", "&nbsp;");
        tail = text.slice(-1) || tail;
      } else if ($isLinkNode(node)) {
        visit(node.getChildren(), [...around, linkTag(node)]);
      } else if ($isElementNode(node)) {
        visit(node.getChildren(), around);
      }
    }
  };
  visit(parent.getChildren(), []);
  stand([]);
  if (tail === "\n" || html === "") return `${html}<br>`;
  // Nothing shows of a space at the end, nor of a mark or a link that is only around that.
  const bare = /<(?:(strong|em|u|s|code)><\/\1|a href="[^<>]*><\/a)>(?=(?:<\/[\w-]+>)*$)/;
  html = html.replace(/ +(?=(?:<\/[\w-]+>)*$)/, "");
  while (bare.test(html)) html = html.replace(bare, "");
  return html;
}

const marksOf = (node: TextNode) =>
  textMarks.filter(({ bit }) => node.getFormat() & bit).map(({ tag }) => `<${tag}>`);

function $list(list: ListNode, additions: Additions): string {
  const tag = list.getListType() === "number" ? "ol" : "ul";
  const start = tag === "ol" && list.getStart() !== 1 ? ` start="${list.getStart()}"` : "";
  const items: string[] = [];
  for (const item of list.getChildren()) {
    if (!$isElementNode(item)) continue;
    const inner = item.getFirstChild();
    if (!$isListNode(inner)) items.push($isBare(item) ? "" : $inline(item, additions));
    else {
      // It belongs to the item before it, also to an empty one.
      const before = items.pop();
      items.push(`${before === "" ? "<br>" : (before ?? "")}${$list(inner, additions)}`);
    }
  }
  return `<${tag}${start}>${items.map((item) => `<li>${item}</li>`).join("")}</${tag}>`;
}

const $isBare = (node: ElementNode) => node.getChildrenSize() === 0;

function $block(node: LexicalNode, additions: Additions): string {
  const own = $own(node, additions);
  if (own) {
    const inner = own.text === undefined && $isElementNode(node) ? $inline(node, additions) : "";
    return `${startTag(own)}${inner || escaped(own.text ?? "")}</${own.tag}>`;
  }
  if (node instanceof DividerNode) return "<hr>";
  if (node instanceof PictureNode) {
    if ($isOnItsWay(node)) return "";
    return `<img src="${quoted(node.getSrc())}" alt="${quoted(node.getAlt())}">`;
  }
  if ($isListNode(node)) return $list(node, additions);
  if ($isCodeNode(node)) {
    const language = node.getLanguage();
    const named = language ? ` class="language-${quoted(language)}"` : "";
    // A browser shows nothing of a line break at the end, and it is left out again when it is read.
    const text = node.getTextContent().replace(/\n$/, "\n\n");
    return `<pre><code${named}>${escaped(text)}</code></pre>`;
  }
  if (!$isElementNode(node)) return "";
  const tag = $isHeadingNode(node) ? node.getTag() : $isQuoteNode(node) ? "blockquote" : "p";
  return `<${tag}>${$inline(node, additions)}</${tag}>`;
}

/** Whether there is nothing in it that anybody would miss. */
const $isEmptyText = (additions: Additions) =>
  $getRoot().getTextContent().trim() === "" &&
  !additions.some(({ node }) => $nodesOfType(node).length > 0) &&
  !$getRoot()
    .getChildren()
    .some((node) => $isDecoratorNode(node) && !$isOnItsWay(node));

/** A picture whose address only this page knows. */
const $isOnItsWay = (node: LexicalNode) => node instanceof PictureNode && node.getUpload() !== null;

/** The text as HTML, the same for the same text. `""` for none. */
export function $writeHtml(additions: Additions = []): string {
  if ($isEmptyText(additions)) return "";
  return $getRoot()
    .getChildren()
    .map((node) => $block(node, additions))
    .join("");
}

/** The text as Lexical's JSON. `""` for none. Runs in a read of the editor. */
export function $writeJson(additions: Additions = []): string {
  if ($isEmptyText(additions)) return "";
  const children = $getRoot()
    .getChildren()
    .filter((node) => !$isOnItsWay(node))
    .map($json);
  return JSON.stringify({ root: { ...$getRoot().exportJSON(), children } });
}
const $json = (node: LexicalNode): object => ({
  ...node.exportJSON(),
  ...($isElementNode(node) && { children: node.getChildren().map($json) }),
});

/** The letters alone, a line for each block. */
export const $writeText = (): string =>
  $getRoot()
    .getTextContent()
    .replace(/\n{2,}/g, "\n")
    .trim();

/* Keeping to what is allowed */

const $unwrap = (node: ElementNode) => {
  for (const child of node.getChildren()) node.insertBefore(child);
  node.remove();
};

/** Puts a divider or a picture between the blocks. What it goes into is split, where both halves have something. */
export function $putBetween(node: LexicalNode, at: PointCaret<"next">): void {
  $insertNodeToNearestRootAtCaret(node, at, { $shouldSplit: () => false });
}

/** The same with one that is in a block, in whichever way it came there. */
const $lift = (node: LexicalNode) => {
  if (!$isRootNode(node.getParent())) $putBetween(node, $getSiblingCaret(node, "next"));
};

const $isBlock = (node: LexicalNode | null): node is ElementNode =>
  $isElementNode(node) && !node.isInline();

/** An item holds letters, or another list alone. Whatever else is pasted into it gets items beside it. */
function $spread(item: ListItemNode): void {
  const children = item.getChildren();
  const [first] = children;
  if (!children.some($isBlock) || (children.length === 1 && $isListNode(first))) return;
  let last = item;
  let line: ListItemNode | null = null;
  for (const child of children) {
    const own = $isBlock(child);
    if (own || !line) {
      line = $createListItemNode();
      last.insertAfter(line);
      last = line;
    }
    line.append(...(own && !$isListNode(child) ? child.getChildren() : [child]));
    if (own) line = null;
  }
  item.remove();
}

/** No alignment, indent or style of a block: nothing here writes them. */
const $plain = (node: ElementNode) => {
  if (node.getFormatType()) node.setFormat("");
  if (node.getStyle()) node.setStyle("");
  if (!$isListItemNode(node) && !$isListNode(node) && node.getIndent() > 0) node.setIndent(0);
};

/**
 * Changes whatever isn't allowed as soon as it is in the text, by whichever way it came: a value in
 * JSON, another editor, a shortcut. Runs over the whole text when it begins.
 */
export function keepAllowed(editor: LexicalEditor, allowed: Allowed): () => void {
  const bits = bitsOf(allowed);
  return mergeRegister(
    editor.registerNodeTransform(TextNode, (node) => {
      const kept = $isCodeNode(node.getParent()) ? 0 : node.getFormat() & bits;
      if (node.getFormat() !== kept) node.setFormat(kept);
      if (node.getStyle()) node.setStyle("");
    }),
    editor.registerNodeTransform(ParagraphNode, $plain),
    editor.registerNodeTransform(ListItemNode, (node) => {
      $plain(node);
      $spread(node);
    }),
    editor.registerNodeTransform(HeadingNode, (node) => {
      const tag = headingFor(Number(node.getTag()[1]), allowed);
      if (!tag) node.replace($createParagraphNode(), true);
      else if (tag !== node.getTag()) node.setTag(tag);
      else $plain(node);
    }),
    editor.registerNodeTransform(QuoteNode, (node) => {
      if (!allowed.has("quote")) node.replace($createParagraphNode(), true);
      else $plain(node);
    }),
    editor.registerNodeTransform(CodeNode, (node) => {
      if (!allowed.has("codeblock")) node.replace($createParagraphNode(), true);
      // It becomes a class in HTML, and only this one.
      else if (/[^\w+#.-]/.test(node.getLanguage() ?? "")) node.setLanguage(null);
    }),
    editor.registerNodeTransform(ListNode, (node) => {
      const type = node.getListType() === "number" ? "number" : "bullet";
      if (allowed.has(type === "bullet" ? "bullets" : "numbers")) {
        if (node.getListType() !== type) node.setListType(type);
        return;
      }
      // Its items become paragraphs. One in an item goes with the outer one, a pass later.
      if ($isListItemNode(node.getParent())) return;
      for (const item of node.getChildren()) {
        if (!$isElementNode(item)) continue;
        const inner = item.getFirstChild();
        if ($isListNode(inner)) node.insertBefore(inner);
        else node.insertBefore($createParagraphNode().append(...item.getChildren()));
      }
      node.remove();
    }),
    editor.registerNodeTransform(LinkNode, (node) => {
      const url = allowed.has("link") ? linkAddress(node.getURL()) : null;
      if (!url || node.isEmpty()) {
        $unwrap(node);
        return;
      }
      if (url !== node.getURL()) node.setURL(url);
      const { target, rel } = linkExtras(node.getTarget() === "_blank");
      if (node.getTarget() !== target) node.setTarget(target);
      if (node.getRel() !== rel) node.setRel(rel);
      if (node.getTitle()) node.setTitle(null);
    }),
    editor.registerNodeTransform(DividerNode, (node) => {
      if (allowed.has("divider")) $lift(node);
      else node.remove();
    }),
    editor.registerNodeTransform(PictureNode, (node) => {
      const src = allowed.has("image") ? pictureAddress(node.getSrc()) : null;
      if (!src) node.remove();
      else {
        if (src !== node.getSrc()) node.setPicture(src, node.getAlt(), node.getUpload());
        $lift(node);
      }
    }),
  );
}
