/**
 * What the commands and keys of the rich text editor do to its text. All of it runs in an update of
 * the editor and knows nothing of React.
 */
import { $createCodeNode, $isCodeNode } from "@lexical/code-core";
import { $createLinkNode, $isLinkNode, $toggleLink } from "@lexical/link";
import {
  $isListItemNode,
  $isListNode,
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
  REMOVE_LIST_COMMAND,
} from "@lexical/list";
import {
  BOLD_ITALIC_STAR,
  BOLD_STAR,
  CODE,
  HEADING,
  INLINE_CODE,
  ITALIC_STAR,
  ITALIC_UNDERSCORE,
  ORDERED_LIST,
  QUOTE,
  STRIKETHROUGH,
  type Transformer,
  UNORDERED_LIST,
} from "@lexical/markdown";
import {
  $createHeadingNode,
  $createQuoteNode,
  $isHeadingNode,
  $isQuoteNode,
} from "@lexical/rich-text";
import {
  $caretFromPoint,
  $create,
  $createLineBreakNode,
  $createParagraphNode,
  $createTextNode,
  $findMatchingParent,
  $getRoot,
  $getSelection,
  $insertNodes,
  $insertNodeToNearestRootAtCaret,
  $isDecoratorNode,
  $isElementNode,
  $isLineBreakNode,
  $isParagraphNode,
  $isRangeSelection,
  $isRootNode,
  $isTextNode,
  type ElementNode,
  INDENT_CONTENT_COMMAND,
  type LexicalEditor,
  type LexicalNode,
  OUTDENT_CONTENT_COMMAND,
  type RangeSelection,
} from "lexical";
import { DividerNode, type RichTextFeature, textMarks } from "./rich-text-format.js";

export type Kind = "paragraph" | "h2" | "h3" | "bullets" | "numbers" | "quote" | "codeblock";
type Active = Readonly<Partial<Record<Kind | RichTextFeature, boolean | "mixed">>>;

/** What the caret stands in. */
export interface AtCaret {
  active: Active;
  link: string | null;
  /** Whether there is nothing but one empty paragraph: only then the placeholder has room. */
  bare: boolean;
}

const $isList = (node: LexicalNode) => $isListNode(node);

function $kindOf(node: LexicalNode): Kind {
  const list = $findMatchingParent(node, $isListNode);
  if (list) return list.getListType() === "number" ? "numbers" : "bullets";
  const block = $findMatchingParent(
    node,
    (each) => $isElementNode(each) && $getRoot().is(each.getParent()),
  );
  if ($isHeadingNode(block)) return block.getTag() === "h3" ? "h3" : "h2";
  if ($isQuoteNode(block)) return "quote";
  return $isCodeNode(block) ? "codeblock" : "paragraph";
}

/** The texts and the empty blocks in a selection, without those it only touches with an end. */
function $selected(selection: RangeSelection): LexicalNode[] {
  if (selection.isCollapsed()) return [selection.anchor.getNode()];
  const { anchor, focus } = selection;
  const [start, end] = selection.isBackward() ? [focus, anchor] : [anchor, focus];
  return selection.getNodes().filter((node) => {
    if ($isElementNode(node)) return node.isEmpty();
    if (!$isTextNode(node)) return false;
    if (start.key === node.getKey() && start.offset === node.getTextContentSize()) return false;
    return !(end.key === node.getKey() && end.offset === 0);
  });
}

/** Whether all, none or only some of them are. */
const share = (some: boolean[]) =>
  some.length > 0 && some.every(Boolean) ? true : some.includes(true) ? "mixed" : false;

/** What the caret stands in, for the buttons and the placeholder. */
export function $atCaret(): AtCaret {
  const root = $getRoot();
  const first = root.getFirstChild();
  const bare =
    root.getChildrenSize() < 2 && (first === null || ($isParagraphNode(first) && first.isEmpty()));
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return { active: {}, link: null, bare };

  const nodes = $selected(selection);
  const active: Partial<Record<Kind | RichTextFeature, boolean | "mixed">> = {};
  const texts = nodes.filter($isTextNode);
  for (const { mark, format, bit } of textMarks) {
    active[mark] =
      selection.isCollapsed() || texts.length === 0
        ? selection.hasFormat(format)
        : share(texts.map((node) => (node.getFormat() & bit) !== 0));
  }
  const kinds = nodes.map($kindOf);
  for (const kind of new Set(kinds)) active[kind] = share(kinds.map((each) => each === kind));
  const links = nodes.map((node) => $findMatchingParent(node, $isLinkNode));
  active.link = share(links.map((link) => link !== null));
  return { active, link: links.find((link) => link !== null)?.getURL() ?? null, bare };
}

/** The blocks that are selected: children of the root, or items of a list. */
function $selectedBlocks(selection: RangeSelection): ElementNode[] {
  const found = new Set<ElementNode>();
  for (const node of [selection.anchor.getNode(), ...$selected(selection)]) {
    const block = $findMatchingParent(
      node,
      (each) => $isElementNode(each) && ($isListItemNode(each) || $getRoot().is(each.getParent())),
    );
    if ($isElementNode(block) && !$isList(block)) found.add(block);
  }
  return [...found];
}

export function $setKind(editor: LexicalEditor, kind: Kind): void {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  const had = share([...new Set($selected(selection).map($kindOf))].map((each) => each === kind));
  if (kind === "bullets" || kind === "numbers") {
    editor.dispatchCommand(
      had === true
        ? REMOVE_LIST_COMMAND
        : kind === "bullets"
          ? INSERT_UNORDERED_LIST_COMMAND
          : INSERT_ORDERED_LIST_COMMAND,
      undefined,
    );
    return;
  }
  // Pressed again, it is plain text.
  const next = had === true ? "paragraph" : kind;
  editor.dispatchCommand(REMOVE_LIST_COMMAND, undefined);
  const chosen = $getSelection();
  if (!$isRangeSelection(chosen)) return;
  const blocks = $selectedBlocks(chosen);
  if (next === "codeblock") {
    // One block of code for all lines, not one for each.
    const [first, ...rest] = blocks;
    if (!first) return;
    for (const block of rest) {
      first.append($createLineBreakNode(), ...block.getChildren());
      block.remove();
    }
    first.replace($createCodeNode(), true);
    return;
  }
  for (const block of blocks) {
    block.replace(
      next === "paragraph"
        ? $createParagraphNode()
        : next === "quote"
          ? $createQuoteNode()
          : $createHeadingNode(next),
      true,
    );
  }
}

/** A divider or a picture, with a line after it to go on in. */
export function $insertObject(node: LexicalNode): void {
  if (!$getSelection()) $getRoot().selectEnd();
  const selection = $getSelection();
  if ($isRangeSelection(selection)) {
    if (!selection.isCollapsed()) selection.removeText();
    // Both halves stay what the block was, which Lexical's own way makes a paragraph of.
    const at = $caretFromPoint(selection.anchor, "next");
    const line = $findMatchingParent(
      selection.anchor.getNode(),
      (each) => $isElementNode(each) && !each.isInline() && !$isRootNode(each),
    );
    $insertNodeToNearestRootAtCaret(node, at, { removeEmptyDestination: true });
    // The caret stood at its start, so there is no first half.
    if ($isElementNode(line) && line.isEmpty()) line.remove();
  } else $insertNodes([node]);
  const next = node.getNextSibling();
  if ($isElementNode(next)) next.selectStart();
  else {
    const line = $createParagraphNode();
    node.insertAfter(line);
    line.select();
  }
}

/** What `- `, `## ` and the others do at the start of a line, and stars around a word. */
export function shortcutsFor(allowed: ReadonlySet<RichTextFeature>): Transformer[] {
  const levels = [allowed.has("h2") && 2, allowed.has("h3") && 3].filter(Boolean);
  const divider: Transformer = {
    type: "element",
    dependencies: [DividerNode],
    export: () => null,
    regExp: /^(?:---|\*\*\*|___)\s$/,
    replace: (line) => {
      line.insertBefore($create(DividerNode));
      line.clear();
      line.select();
    },
  };
  const all: [boolean, Transformer][] = [
    [
      levels.length > 0,
      { ...HEADING, regExp: new RegExp(`^(${levels.map((n) => `#{${n}}`).join("|")})\\s`) },
    ],
    [allowed.has("bullets"), UNORDERED_LIST],
    [allowed.has("numbers"), ORDERED_LIST],
    [allowed.has("quote"), QUOTE],
    [allowed.has("codeblock"), CODE],
    [allowed.has("divider"), divider],
    [allowed.has("code"), INLINE_CODE],
    [allowed.has("bold") && allowed.has("italic"), BOLD_ITALIC_STAR],
    [allowed.has("bold"), BOLD_STAR],
    [allowed.has("strike"), STRIKETHROUGH],
    [allowed.has("italic"), ITALIC_STAR],
    [allowed.has("italic"), ITALIC_UNDERSCORE],
  ];
  return all.flatMap(([on, transformer]) => (on ? transformer : []));
}

/** Enter in code: a line with the same indent, or out of it after two empty ones. */
export function $enterInCode(): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return false;
  const { anchor } = selection;
  const code = $findMatchingParent(anchor.getNode(), $isCodeNode);
  if (!code) return false;
  const [before, last] = code.getChildren().slice(-2);
  const atEnd =
    selection.isCollapsed() &&
    anchor.key === code.getKey() &&
    anchor.offset === code.getChildrenSize();
  if (atEnd && $isLineBreakNode(last) && $isLineBreakNode(before)) {
    before.remove();
    last.remove();
    const line = $createParagraphNode();
    code.insertAfter(line);
    line.select();
    return true;
  }
  let line =
    anchor.type === "text" ? anchor.getNode().getTextContent().slice(0, anchor.offset) : "";
  const at = anchor.type === "text" ? anchor.getNode() : code.getChildAtIndex(anchor.offset);
  for (
    let node = at ? at.getPreviousSibling() : code.getLastChild();
    node && !$isLineBreakNode(node);
    node = node.getPreviousSibling()
  ) {
    line = node.getTextContent() + line;
  }
  selection.insertRawText(`\n${/^[ \t]*/.exec(line)?.[0]}`);
  return true;
}

/** Whether the caret is where Tab moves the text and not the focus. */
export function $isTabTaken(): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return false;
  const node = selection.anchor.getNode();
  return $findMatchingParent(node, (each) => $isCodeNode(each) || $isListNode(each)) !== null;
}

/** Moves the items of a list in or out. The first one of a list has none to go under. */
export function $moveItem(editor: LexicalEditor, out: boolean): void {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  const item = $findMatchingParent(selection.anchor.getNode(), $isListItemNode);
  if (!item) return;
  if (out ? item.getIndent() === 0 : !item.getPreviousSibling() || item.getIndent() > 4) return;
  editor.dispatchCommand(out ? OUTDENT_CONTENT_COMMAND : INDENT_CONTENT_COMMAND, undefined);
}

export function $pasteText(text: string): void {
  const lines = text.replace(/\r\n?/g, "\n").replace(/(?<!\n)\n+$/, "");
  const selection = $getSelection();
  if (!/\n{2,}/.test(lines)) {
    if ($isRangeSelection(selection)) selection.insertRawText(lines);
    return;
  }
  // An empty line stands between two paragraphs.
  $insertNodes(
    lines.split(/\n{2,}/).map((part) => {
      const block = $createParagraphNode();
      for (const [i, line] of part.split("\n").entries()) {
        if (i > 0) block.append($createLineBreakNode());
        if (line) block.append($createTextNode(line));
      }
      return block;
    }),
  );
}

/**
 * Whether the files of a paste only picture its text, as with cells of a spreadsheet. A file that is
 * copied in a file manager brings its name as text, and then the file is meant.
 */
export function isPictureOfText(files: readonly File[], data: DataTransfer): boolean {
  const text = data.getData("text/plain").trim();
  if (!text) return false;
  return !text.split(/[\r\n]+/).every((line) => files.some(({ name }) => line.endsWith(name)));
}

/** Links what is selected, changes the link at the caret, or writes the address where neither is. */
export function $setLink(address: string | null): void {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  if (selection.isCollapsed() && address) {
    const link = $findMatchingParent(selection.anchor.getNode(), $isLinkNode);
    if (link) link.setURL(address);
    else {
      const words = address.replace(/^(mailto|tel):/, "");
      $insertNodes([$createLinkNode(address, { rel: null }).append($createTextNode(words))]);
    }
    return;
  }
  $toggleLink(address, { rel: null });
}

export const $isInCode = (selection: RangeSelection) =>
  $findMatchingParent(selection.anchor.getNode(), $isCodeNode) !== null;

/**
 * A click above a first or below a last divider or picture: a browser puts the caret on its wrong
 * side, for there is no text on the right one.
 */
export function $clickBeside(editor: LexicalEditor, event: MouseEvent): boolean {
  const selection = $getSelection();
  // The end of a selection that was drawn with the mouse.
  if ($isRangeSelection(selection) && !selection.isCollapsed()) return false;
  const root = $getRoot();
  for (const after of [true, false]) {
    const node = after ? root.getLastChild() : root.getFirstChild();
    if (!$isDecoratorNode(node)) continue;
    const box = editor.getElementByKey(node.getKey())?.getBoundingClientRect();
    if (!box || (after ? event.clientY <= box.bottom : event.clientY >= box.top)) continue;
    const at = after ? root.getChildrenSize() : 0;
    root.select(at, at);
    return true;
  }
  return false;
}
