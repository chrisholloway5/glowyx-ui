/**
 * What a rich text may hold, how it is written as HTML, and how it is kept to what is allowed,
 * by whichever way something came into it.
 */
import { $isCodeNode, CodeNode } from "@lexical/code-core";
import { $isLinkNode, LinkNode } from "@lexical/link";
import {
  $createListItemNode,
  $isListItemNode,
  $isListNode,
  ListItemNode,
  ListNode,
} from "@lexical/list";
import { $isHeadingNode, $isQuoteNode, HeadingNode, QuoteNode } from "@lexical/rich-text";
import {
  $create,
  $createParagraphNode,
  $getRoot,
  $getSiblingCaret,
  $insertNodeToNearestRootAtCaret,
  $isDecoratorNode,
  $isElementNode,
  $isLineBreakNode,
  $isRootNode,
  $isTextNode,
  $nodesOfType,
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

export type Allowed = ReadonlySet<RichTextFeature>;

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
export type Additions = readonly RichTextAddition[];

/** The marks that may be there, as Lexical counts them. */
export const bitsOf = (allowed: Allowed) =>
  textMarks.reduce((bits, { mark, bit }) => (allowed.has(mark) ? bits | bit : bits), 0);

/**
 * An address as a browser reads it, or `null` for one that isn't safe. In one of the own site no colon
 * stands before the first slash: a program that cuts off more than a browser does would find a scheme.
 */
function addressOf(text: string, schemes: readonly string[]): string | null {
  const href = safeUrl(text, { schemes })?.href ?? null;
  return href && /^(?!(?:https?|mailto|tel|blob|data):)[^/?#]*:/.test(href) ? null : href;
}

/** The address as a link may have it, or `null` for one that must stay text. */
export function linkAddress(text: string): string | null {
  const href = addressOf(text, ["http", "https", "mailto", "tel"]);
  // As it was written, where the only difference is the slash that a browser adds.
  return href === `${text}/` ? text : href;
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
export function pictureAddress(text: string): string | null {
  const href = addressOf(text, ["http", "https", "blob", "data"]);
  return /^data:(?!image\/(?:png|jpe?g|gif|webp|avif|bmp)[;,])/i.test(href ?? "") ? null : href;
}

/** Which heading stands for one of `level`: the text's own begin at the second. */
export function headingFor(level: number, allowed: Allowed): "h2" | "h3" | null {
  const [first, second] = level < 3 ? (["h2", "h3"] as const) : (["h3", "h2"] as const);
  return allowed.has(first) ? first : allowed.has(second) ? second : null;
}

/** What a link has beside its address. */
export const linkExtras = (blank: boolean) =>
  blank ? { target: "_blank", rel: "noopener" } : { target: null, rel: null };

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

/** Nothing stands in these, so they have no end. */
const endTag = (tag: string) =>
  /^(?:area|br|col|embed|hr|img|input|source|track|wbr)$/i.test(tag) ? "" : `</${tag}>`;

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
        html += `${startTag(own)}${escaped(own.text ?? "")}${endTag(own.tag)}`;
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
    return `${startTag(own)}${inner || escaped(own.text ?? "")}${endTag(own.tag)}`;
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
  !additions.some(({ node }) =>
    // One that stood around letters, as a comment does, is nothing without them.
    $nodesOfType(node).some((each) => !($isElementNode(each) && each.isInline() && each.isEmpty())),
  ) &&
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
