/**
 * The way from HTML to the nodes of the rich text editor. HTML is read into nodes one by one and never
 * copied: what isn't named here doesn't exist in the text, whatever a clipboard brings.
 */
import { $createCodeNode } from "@lexical/code-core";
import { $createLinkNode, $isLinkNode } from "@lexical/link";
import {
  $createListItemNode,
  $createListNode,
  $isListItemNode,
  $isListNode,
  type ListItemNode,
  type ListNode,
} from "@lexical/list";
import { $createHeadingNode, $createQuoteNode, $isQuoteNode } from "@lexical/rich-text";
import {
  $create,
  $createLineBreakNode,
  $createParagraphNode,
  $createTextNode,
  $generateNodesFromRawText,
  $getRoot,
  $isDecoratorNode,
  $isElementNode,
  $isLineBreakNode,
  $isTextNode,
  $parseSerializedNode,
  type ElementNode,
  IS_BOLD,
  IS_CODE,
  IS_ITALIC,
  IS_STRIKETHROUGH,
  IS_UNDERLINE,
  type LexicalNode,
  type SerializedLexicalNode,
} from "lexical";
import {
  $createPicture,
  type Additions,
  type Allowed,
  bitsOf,
  DividerNode,
  headingFor,
  linkAddress,
  linkExtras,
  pictureAddress,
} from "./rich-text-format.js";

/** What has no place in a text, with everything in it. */
const unread = new Set(
  "title meta link base head template noscript iframe object embed svg math button select textarea input audio video canvas xml".split(
    " ",
  ),
);
const blocks = new Set(
  "address article aside blockquote dd details dialog div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr legend li main nav ol p pre section summary table tbody tfoot thead tr ul".split(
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
  return { type: numbered ? "number" : "bullet", level: Number(found[1]) || 1 };
}
const isWordMarker = (element: Element) =>
  /mso-list:\s*ignore/i.test(element.getAttribute("style") ?? "");

/** Whether a picture draws letters, as mails and chats do with their smileys. */
const isSmiley = (alt: string) =>
  /^(?:[\p{Extended_Pictographic}\p{RI}\p{EMod}]|\u200d|\ufe0f)+$/u.test(alt);

/** What a browser doesn't show, or what a program put there for itself. */
const isHidden = (element: Element) =>
  // Those of a drawing or a formula, which may be named as those of a text are.
  !(element instanceof HTMLElement) ||
  element.hidden ||
  element.style.display === "none" ||
  isWordMarker(element) ||
  element.className === "Apple-interchange-newline";

const $breakBetween = (into: ElementNode, from: ElementNode) =>
  into.append($createLineBreakNode(), ...from.getChildren());

/** Makes lines of one block of several, and gives back what isn't a line. */
const $joinLines = (into: ElementNode, made: readonly LexicalNode[]) =>
  made.filter((each) => {
    if (!$isElementNode(each)) return true;
    if (into.isEmpty()) into.append(...each.getChildren());
    else $breakBetween(into, each);
    return false;
  });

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
  let wordLists: { list: ListNode; level: number }[] = [];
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
    if (isHidden(element)) return;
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
      // It holds lines. A list in it has none of its own then, and a picture comes after it.
      const lines = new Set(
        [...allowed].filter((each) => !/^(?:h2|h3|bullets|numbers|quote|codeblock)$/.test(each)),
      );
      const others = $isElementNode(made)
        ? $joinLines(
            made,
            $blocksIn(element, run, $createParagraphNode, lines, pictures, additions),
          )
        : [];
      add([made, ...others]);
      return;
    }
    if (unread.has(tag)) return;
    if (tag === "br") {
      inLine(run).append($createLineBreakNode());
      tail = "\n";
      return;
    }
    if (tag === "img") {
      const src = pictureAddress(element.getAttribute("src") ?? "");
      const alt = element.getAttribute("alt") ?? "";
      if (src && pictures(src)) add([$createPicture(src, alt)]);
      else if (isSmiley(alt)) write(alt, run);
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
      for (const each of element.querySelectorAll("*")) {
        const alt = each.getAttribute("alt") ?? "";
        if (isHidden(each) || unread.has(each.localName)) each.remove();
        else if (isSmiley(alt)) each.replaceWith(alt);
      }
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
      const { type, level } = word;
      const item = $createListItemNode();
      const others = $joinLines(item, inside(element, run, $createListItemNode));
      // Another block has come in between.
      if (out.at(-1) !== wordLists[0]?.list) wordLists = [];
      while ((wordLists.at(-2)?.level ?? 0) >= level) wordLists.pop();
      // Levels may be left out: the third below the first is one step in, and a second then stands beside it.
      let last = wordLists.at(-1);
      if (last && last.level > level) last.level = level;
      if (last?.level === level && last.list.getListType() !== type) last = void wordLists.pop();
      if (last?.level !== level) {
        const list = $createListNode(type);
        const around = wordLists.at(-1);
        if (around) around.list.append($createListItemNode().append(list));
        else out.push(list);
        last = { list, level };
        wordLists.push(last);
      }
      last.list.append(item);
      if (others.length > 0) add(others);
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
      } else if (!(each instanceof DividerNode)) pictures.push(each);
    }
    if (made.length === 0 && !added.has(child)) list.append($createListItemNode());
  }
  return pictures;
}

/**
 * What a text holds, in a page of its own where nothing runs or loads. Nothing in it can stand in for
 * what is asked for here: to a script, `<img name="body">` is the body of its page, so this isn't one. And
 * a form answers to the names of its fields as if they were its own, so they lose them. Scripts and styles
 * go first: a node of an app would take their letters for its own.
 */
function contentOf(html: string): DocumentFragment {
  const { content } = Object.assign(document.createElement("template"), { innerHTML: html });
  for (const each of content.querySelectorAll("script,style")) each.remove();
  const fields = "button,fieldset,img,input,object,output,select,textarea";
  for (const field of content.querySelector("form") ? content.querySelectorAll(fields) : []) {
    field.removeAttribute("name");
    field.removeAttribute("id");
  }
  return content;
}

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
  const run: Run = { bits: 0, link: null, pre: false, within: null };
  const takes = (src: string) =>
    allowed.has("image") && (typeof pictures === "boolean" ? pictures : pictures(src));
  return $blocksIn(contentOf(html), run, $createParagraphNode, allowed, takes, additions);
}

/** Whether what was copied is a part of one line, which goes in between the words. */
export const isInlineHtml = (html: string): boolean =>
  !contentOf(html).querySelector([...blocks, "br"].join(","));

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
