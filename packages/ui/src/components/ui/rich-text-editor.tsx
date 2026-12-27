"use client";

import { $createCodeNode, $isCodeNode, registerCodeIndentation } from "@lexical/code-core";
import { createEmptyHistoryState, registerHistory } from "@lexical/history";
import { $createLinkNode, $isLinkNode, $toggleLink } from "@lexical/link";
import {
  $isListItemNode,
  $isListNode,
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
  REMOVE_LIST_COMMAND,
  registerList,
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
  registerMarkdownShortcuts,
  STRIKETHROUGH,
  type Transformer,
  UNORDERED_LIST,
} from "@lexical/markdown";
import {
  $createHeadingNode,
  $createQuoteNode,
  $isHeadingNode,
  $isQuoteNode,
  DRAG_DROP_PASTE,
  registerRichText,
} from "@lexical/rich-text";
import { cn } from "cn";
import {
  $addUpdateTag,
  $create,
  $createLineBreakNode,
  $createNodeSelection,
  $createParagraphNode,
  $createTextNode,
  $findMatchingParent,
  $getNearestNodeFromDOMNode,
  $getRoot,
  $getSelection,
  $insertNodes,
  $isDecoratorNode,
  $isElementNode,
  $isLineBreakNode,
  $isNodeSelection,
  $isParagraphNode,
  $isRangeSelection,
  $isTextNode,
  $nodesOfType,
  $onUpdate,
  $setSelection,
  BLUR_COMMAND,
  CAN_REDO_COMMAND,
  CAN_UNDO_COMMAND,
  CLEAR_HISTORY_COMMAND,
  CLICK_COMMAND,
  COMMAND_PRIORITY_LOW,
  COMMAND_PRIORITY_NORMAL,
  CONTROLLED_TEXT_INSERTION_COMMAND,
  COPY_COMMAND,
  CUT_COMMAND,
  createEditor,
  DRAGOVER_COMMAND,
  DRAGSTART_COMMAND,
  DROP_COMMAND,
  type ElementNode,
  FORMAT_TEXT_COMMAND,
  HISTORIC_TAG,
  HISTORY_MERGE_TAG,
  HISTORY_PUSH_TAG,
  INDENT_CONTENT_COMMAND,
  INSERT_PARAGRAPH_COMMAND,
  KEY_DOWN_COMMAND,
  KEY_ESCAPE_COMMAND,
  KEY_TAB_COMMAND,
  type LexicalEditor,
  type LexicalNode,
  mergeRegister,
  OUTDENT_CONTENT_COMMAND,
  PASTE_COMMAND,
  PASTE_TAG,
  type RangeSelection,
  REDO_COMMAND,
  SKIP_DOM_SELECTION_TAG,
  UNDO_COMMAND,
} from "lexical";
import {
  type CSSProperties,
  createContext,
  type ForwardedRef,
  forwardRef,
  type MouseEvent,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { isApple } from "../../lib/hotkey.js";
import {
  $createPicture,
  $readHtml,
  $readJson,
  $writeHtml,
  $writeJson,
  $writeText,
  DividerNode,
  isInlineHtml,
  keepAllowed,
  PictureNode,
  pastedAddress,
  pictureAddress,
  plainText,
  richTextNodes,
  textMarks,
  typedAddress,
} from "../../lib/rich-text-format.js";
import { $keepPlace, $putPlace } from "../../lib/rich-text-place.js";
import { FormValue, type FormValueField } from "./form-value.js";

/** Everything a rich text can have, in the order of a toolbar. */
export const richTextFeatures = [
  "bold",
  "italic",
  "underline",
  "strike",
  "code",
  "link",
  "h2",
  "h3",
  "bullets",
  "numbers",
  "quote",
  "codeblock",
  "divider",
  "image",
] as const;

export type RichTextFeature = (typeof richTextFeatures)[number];

/** What `run` does: a feature, `"paragraph"` for plain text, or a step back and forward. */
export type RichTextCommand = Exclude<RichTextFeature, "image"> | "paragraph" | "undo" | "redo";

export interface RichTextLabels {
  /** What is spoken with `on` and `off`, such as `"bold"`. */
  names: Readonly<Record<RichTextFeature | "paragraph", string>>;
  /** Spoken when a format begins and ends. Default `"bold on"` and `"bold off"`. */
  on: (name: string) => string;
  off: (name: string) => string;
  /** The description of an editor that has lists or code. */
  tabHint: string;
  /** Spoken after Escape in a list or in code. */
  tabFree: string;
  /** Spoken while a picture is on its way, and when it is there. */
  pictureAdding: string;
  pictureAdded: string;
  /** Shown below the text, until something else is done in it, as the two about Tab are. */
  pictureFailed: string;
  pictureRefused: string;
  fileRefused: string;
}

export interface RichTextChangeDetails {
  /** The letters alone, a line for each block: what a count or a preview needs. */
  text: string;
}

export interface RichTextEditorOwnProps {
  /** The text in `format`, when you keep it yourself. `""` is an empty one. */
  value?: string | undefined;
  /** The text to begin with. Default `""`. */
  defaultValue?: string | undefined;
  /** Called at each change, with `""` when nothing is left. */
  onValueChange?: ((value: string, details: RichTextChangeDetails) => void) | undefined;
  /** What the value is: HTML, or the JSON of Lexical. Default `"html"`. */
  format?: "html" | "json" | undefined;
  /** What the text may have. Anything else goes, typed, pasted or in the value. Default: all of `richTextFeatures`. */
  features?: readonly RichTextFeature[] | undefined;
  /** Shown where the first line will be, while there is none. */
  placeholder?: string | undefined;
  /** The height of the text at least, in px or with a unit. Default `"6rem"`. */
  minHeight?: number | string | undefined;
  /** The height from which the text scrolls. Default: it grows with the text. */
  maxHeight?: number | string | undefined;
  /**
   * Uploads a picture that was pasted or dropped, and gives its address, or `{ src, alt }`. The
   * picture stands there dimmed until then. Without it, pictures are refused with a word.
   */
  onImagePaste?: ((file: File) => Promise<string | { src: string; alt?: string }>) | undefined;
  /**
   * Asks for the address of a link, on Ctrl+K or Cmd+K and when `run("link")` is called without one.
   * It gets the address at the caret, or `null`. Give `""` to take the link away, `null` to change nothing.
   */
  onLinkRequest?: ((address: string | null) => string | null | Promise<string | null>) | undefined;
  /** The name in the form's data. The name of a Field around it comes first. */
  name?: string | undefined;
  required?: boolean | undefined;
  /** Takes it out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** Shows the text, which can be read and copied but not changed. Default `false`. */
  readOnly?: boolean | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** The text and the room around it, as Input's. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** The words it says itself. */
  labels?: Partial<RichTextLabels> | undefined;
}

/** `aria-label`, `aria-labelledby`, `aria-describedby` and `aria-invalid` go to the text, everything else to the frame. */
export type RichTextEditorProps = Omit<PartProps<"div">, keyof RichTextEditorOwnProps> &
  RichTextEditorOwnProps;

const defaultLabels: RichTextLabels = {
  names: {
    paragraph: "plain text",
    bold: "bold",
    italic: "italic",
    underline: "underline",
    strike: "strikethrough",
    code: "code",
    link: "link",
    h2: "heading",
    h3: "small heading",
    bullets: "bulleted list",
    numbers: "numbered list",
    quote: "quote",
    codeblock: "code block",
    divider: "divider",
    image: "picture",
  },
  on: (name) => `${name} on`,
  off: (name) => `${name} off`,
  tabHint: "In lists and code, Tab moves the text in. Press Escape, then Tab, to leave.",
  tabFree: "Tab now leaves the text",
  pictureAdding: "Adding the picture",
  pictureAdded: "Picture added",
  pictureFailed: "That picture couldn't be added. Try again.",
  pictureRefused: "Pictures can't be added here.",
  fileRefused: "Only pictures can be added here.",
};

type Kind = "paragraph" | "h2" | "h3" | "bullets" | "numbers" | "quote" | "codeblock";
type Active = Readonly<Partial<Record<RichTextCommand, boolean | "mixed">>>;

/** What the caret stands in. */
interface AtCaret {
  active: Active;
  link: string | null;
  /** Whether there is nothing but one empty paragraph: only then the placeholder has room. */
  bare: boolean;
}

interface Snapshot extends AtCaret {
  canUndo: boolean;
  canRedo: boolean;
}

const nothing: Snapshot = {
  active: {},
  link: null,
  bare: true,
  canUndo: false,
  canRedo: false,
};

/** The newest snapshot. Only what shows it renders again, and only when it is another one. */
function createStore() {
  let now = nothing;
  const listeners = new Set<() => void>();
  return {
    get: () => now,
    set(next: Partial<Snapshot>) {
      const merged = { ...now, ...next };
      if (JSON.stringify(merged) === JSON.stringify(now)) return;
      now = merged;
      for (const listener of listeners) listener();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
type Store = ReturnType<typeof createStore>;

/** What stands below the text: what couldn't be done, or how a key works. */
interface Notice {
  text: string;
  hint: boolean;
}

interface EditorContext {
  editor: LexicalEditor;
  store: Store;
  features: readonly RichTextFeature[];
  field: FormValueField;
  label: string | undefined;
  labelledBy: string | undefined;
  describedBy: string | undefined;
  invalid: PartProps<"div">["aria-invalid"];
  readOnly: boolean;
  /** Whether the text is on the page. Before, and on a server, `fallback` stands there. */
  ready: boolean;
  fallback: string;
  placeholder: string | undefined;
  hint: string | null;
  hintId: string;
  notice: Notice | null;
  size: FieldSize;
  box: CSSProperties;
  setElement: (element: HTMLElement | null) => void;
  run: (command: RichTextCommand, value?: string | null) => boolean;
}

const RichTextContext = createContext<EditorContext | null>(null);

function useEditor(name: string): EditorContext {
  const context = useContext(RichTextContext);
  if (!context) throw new Error(`Glowyx UI: ${name} must be used inside a RichTextEditor.`);
  return context;
}

export interface UseRichTextReturn {
  /** What the editor allows. */
  features: readonly RichTextFeature[];
  /** Whether what is selected has a format: `"mixed"` when only a part of it has. */
  isActive: (command: RichTextCommand) => boolean | "mixed";
  /** The address of the link at the caret. */
  link: string | null;
  canUndo: boolean;
  canRedo: boolean;
  /** Whether the text can't be changed now: the editor is disabled or read-only. */
  disabled: boolean;
  /**
   * Turns a format on or off, or takes a step back or forward. `"link"` takes an address, `null` to
   * take the link away, and without either asks `onLinkRequest`. Says whether it did anything: not
   * for a feature that is left out, or an address that isn't safe.
   */
  run: (command: RichTextCommand, value?: string | null) => boolean;
  /** Puts the caret back where it was. */
  focus: () => void;
  /** Lexical's own editor, for what isn't here. */
  editor: LexicalEditor;
}

/** The commands of the RichTextEditor around it, and what the caret stands in. For buttons of your own. */
export function useRichText(): UseRichTextReturn {
  const { editor, store, features, field, readOnly, run } = useEditor("useRichText");
  const { active, link, canUndo, canRedo } = useSyncExternalStore(
    store.subscribe,
    store.get,
    () => nothing,
  );
  return {
    features,
    isActive: (command) => active[command] ?? false,
    link,
    canUndo,
    canRedo,
    disabled: field.disabled || readOnly,
    run,
    focus: () => editor.focus(),
    editor,
  };
}

/* What the caret stands in */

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

function $atCaret(): AtCaret {
  const root = $getRoot();
  const first = root.getFirstChild();
  const bare =
    root.getChildrenSize() < 2 && (first === null || ($isParagraphNode(first) && first.isEmpty()));
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return { active: {}, link: null, bare };

  const nodes = $selected(selection);
  const active: Partial<Record<RichTextCommand, boolean | "mixed">> = {};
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

/* Commands */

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

function $setKind(editor: LexicalEditor, kind: Kind): void {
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
function $insertObject(node: LexicalNode): void {
  if (!$getSelection()) $getRoot().selectEnd();
  $insertNodes([node]);
  const next = node.getNextSibling();
  if ($isElementNode(next)) next.selectStart();
  else {
    const line = $createParagraphNode();
    node.insertAfter(line);
    line.select();
  }
}

/** What `- `, `## ` and the others do at the start of a line, and stars around a word. */
function shortcutsFor(allowed: ReadonlySet<RichTextFeature>): Transformer[] {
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
function $enterInCode(): boolean {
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
function $isTabTaken(): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return false;
  const node = selection.anchor.getNode();
  return $findMatchingParent(node, (each) => $isCodeNode(each) || $isListNode(each)) !== null;
}

/** Moves the items of a list in or out. The first one of a list has none to go under. */
function $moveItem(editor: LexicalEditor, out: boolean): void {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  const item = $findMatchingParent(selection.anchor.getNode(), $isListItemNode);
  if (!item) return;
  if (out ? item.getIndent() === 0 : !item.getPreviousSibling() || item.getIndent() > 4) return;
  editor.dispatchCommand(out ? OUTDENT_CONTENT_COMMAND : INDENT_CONTENT_COMMAND, undefined);
}

function $pasteText(text: string): void {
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
function isPictureOfText(files: readonly File[], data: DataTransfer): boolean {
  const text = data.getData("text/plain").trim();
  if (!text) return false;
  return !text.split(/[\r\n]+/).every((line) => files.some(({ name }) => line.endsWith(name)));
}

/** The addresses of pictures that were copied or cut in an editor of this page: those may come back. */
const copied = new Set<string>();
/** The editor that the last drag began in. */
let dragged = "";

/**
 * A click above a first or below a last divider or picture: a browser puts the caret on its wrong
 * side, for there is no text on the right one.
 */
function $clickBeside(editor: LexicalEditor, event: globalThis.MouseEvent): boolean {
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

/* The editor */

const onError = (error: Error) => {
  throw error;
};

type Uploaded = { src: string; alt?: string } | null;

interface Options {
  allowed: ReadonlySet<RichTextFeature>;
  format: "html" | "json";
  store: Store;
  labels: RichTextLabels;
  onImagePaste: RichTextEditorOwnProps["onImagePaste"];
  onChange: (value: string, text: string) => void;
  /** Shows what couldn't be done, or with `hint` what a key does now. */
  onNotice: (message: string | null, hint?: boolean) => void;
  /** Asks for the address of a link, if anybody can. */
  askLink: (() => void) | undefined;
  /** Called after each change of the text or the selection. Says whether `onChange` has to hear of the text in any case. */
  onRest: () => boolean;
  say: (message: string) => void;
}

/** Lexical in React: an editor that lives as long as the component, and what it does here. */
function useLexical(options: Options) {
  const { allowed, format, store } = options;
  const [editor] = useState(() =>
    createEditor({
      namespace: "glowyx-rich-text",
      nodes: richTextNodes,
      theme: {
        // Lexical draws these as plain spans. "glowyx" marks them as ours for styles.css.
        text: {
          underline: "glowyx underline",
          strikethrough: "glowyx line-through",
          underlineStrikethrough: "glowyx [text-decoration-line:underline_line-through]",
        },
      },
      onError,
    }),
  );
  const latest = useStableCallback(() => options);
  /** The value that the text on the page has, or `null` before the first. */
  const written = useRef<string | null>(null);
  /** While a value from outside goes into the text. */
  const loading = useRef(false);
  /** The format somebody has just asked for, to say whether it is on now. */
  const asked = useRef<RichTextCommand | null>(null);
  /** Set by Escape: the next Tab leaves. */
  const free = useRef(false);
  /** The pictures by the address of their preview, and what has become of them: `null` when it failed. */
  const uploads = useRef(new Map<string, Uploaded | undefined>());

  const write = useStableCallback((from: LexicalEditor) =>
    from.getEditorState().read(() => (format === "json" ? $writeJson() : $writeHtml()), {
      editor: from,
    }),
  );

  /**
   * Puts a value into the text and gives it back as the editor writes it. It is read beside the text:
   * where it says the same in other words, nothing is touched, neither the caret nor the way back.
   */
  const load = useStableCallback((value: string): string => {
    const spare = createEditor({ nodes: richTextNodes, onError });
    keepAllowed(spare, allowed);
    registerList(spare);
    const discrete = { discrete: true } as const;
    spare.update(() => {
      let nodes: LexicalNode[] = [];
      if (value) {
        nodes =
          format === "json" ? $readJson(value) : $readHtml(value, { allowed, pictures: true });
      }
      const root = $getRoot();
      root.append(...nodes.filter((node) => $isElementNode(node) || $isDecoratorNode(node)));
    }, discrete);
    spare.update(() => {
      if ($getRoot().isEmpty()) $getRoot().append($createParagraphNode());
    }, discrete);
    const next = write(spare);
    if (next === written.current) return next;

    const place = editor.read($keepPlace);
    const focused = editor.getRootElement()?.contains(document.activeElement) === true;
    const caret = place.caret;
    spare.update(() => {
      $putPlace(focused ? place : { ...place, caret: null });
      if (focused && !caret) $getRoot().selectEnd();
    }, discrete);
    loading.current = true;
    editor.dispatchCommand(CLEAR_HISTORY_COMMAND, undefined);
    editor.setEditorState(spare.getEditorState(), { tag: HISTORY_MERGE_TAG });
    if (caret && !focused) {
      // For a button that is pressed next. The page's own selection stays where somebody is now.
      const tag = [HISTORY_MERGE_TAG, SKIP_DOM_SELECTION_TAG];
      editor.update(() => $putPlace({ ...place, pictures: [] }), { ...discrete, tag });
    }
    loading.current = false;
    written.current = next;
    return next;
  });

  /** Puts the pictures that have arrived in the place of their previews. */
  const settle = useStableCallback(() => {
    if (uploads.current.size === 0) return;
    editor.update(
      () => {
        for (const node of $nodesOfType(PictureNode)) {
          if (uploads.current.get(node.getUpload() ?? "") !== undefined) node.markDirty();
        }
      },
      { tag: HISTORY_MERGE_TAG },
    );
  });

  const addPictures = useStableCallback((files: readonly File[]) => {
    const { onImagePaste, labels, onNotice, say } = options;
    const pictures = files.filter((file) => file.type.startsWith("image/"));
    if (!onImagePaste || !allowed.has("image")) {
      onNotice(labels.pictureRefused);
      return;
    }
    onNotice(pictures.length < files.length ? labels.fileRefused : null);
    if (pictures.length > 0) say(labels.pictureAdding);
    for (const file of pictures) {
      const preview = URL.createObjectURL(file);
      uploads.current.set(preview, undefined);
      editor.update(() => $insertObject($createPicture(preview, "", preview)), { tag: PASTE_TAG });
      const finish = (given: Uploaded) => {
        const result = given && pictureAddress(given.src) ? given : null;
        // Somebody may have taken it out meanwhile, and then there is nothing to say.
        const there = editor.read(() =>
          $nodesOfType(PictureNode).some((node) => node.getUpload() === preview),
        );
        uploads.current.set(preview, result);
        settle();
        URL.revokeObjectURL(preview);
        if (!there) return;
        if (result) latest().say(latest().labels.pictureAdded);
        else latest().onNotice(latest().labels.pictureFailed);
      };
      // In a promise of its own, so that one that throws at once counts as failed too.
      new Promise<string | { src: string; alt?: string }>((give) => give(onImagePaste(file))).then(
        (given) => finish(typeof given === "string" ? { src: given } : given),
        () => finish(null),
      );
    }
  });

  const $paste = useStableCallback((html: string, text: string) => {
    const selection = $getSelection();
    if (!$isRangeSelection(selection) && !$isNodeSelection(selection)) return;
    if ($isRangeSelection(selection)) {
      if ($findMatchingParent(selection.anchor.getNode(), $isCodeNode)) {
        selection.insertRawText(text);
        return;
      }
      const address = allowed.has("link") ? pastedAddress(text) : null;
      if (address && !selection.isCollapsed()) {
        $toggleLink(address, { rel: null });
        return;
      }
      if (address) {
        $insertNodes([
          $createLinkNode(address, { rel: null }).append($createTextNode(text.trim())),
        ]);
        return;
      }
    }
    const pictures = (src: string) => copied.has(src) || uploads.current.has(src);
    const nodes = html ? $readHtml(html, { allowed, pictures }) : [];
    const [only] = nodes;
    if (
      nodes.length === 1 &&
      $isElementNode(only) &&
      $isParagraphNode(only) &&
      isInlineHtml(html)
    ) {
      $insertNodes(only.getChildren());
    } else if (nodes.length > 0) {
      $insertNodes(nodes);
    } else if (text) {
      $pasteText(text);
    } else if (/<img[\s/]/i.test(html)) {
      options.onNotice(options.labels.pictureRefused);
    }
  });

  const onUpdate = useStableCallback((tags: ReadonlySet<string>, changed: boolean) => {
    const { labels, say, onChange, onNotice, onRest } = options;
    const was = store.get().active;
    // The state that has just been shown: another update may already wait behind it.
    const shown = editor.getEditorState();
    const now = shown.read($atCaret, { editor });
    store.set(now);
    markSelected(editor);
    if (tags.has(HISTORIC_TAG)) settle();

    const command = asked.current;
    asked.current = null;
    const said = (name: RichTextCommand, on: boolean) => {
      if (name in labels.names) {
        say(labels[on ? "on" : "off"](labels.names[name as RichTextFeature | "paragraph"]));
      }
    };
    if (command) said(command, now.active[command] === true);
    else if (tags.has(HISTORY_PUSH_TAG) && !loading.current) {
      // "## " has made a heading.
      const kinds = ["h2", "h3", "bullets", "numbers", "quote", "codeblock"] as const;
      const begun = kinds.find((kind) => now.active[kind] && !was[kind]);
      if (begun) said(begun, true);
    }

    if (loading.current) return;
    const insists = onRest();
    if (!changed && !insists) return;
    const next = write(editor);
    if (next === written.current && !insists) return;
    written.current = next;
    if (!tags.has(HISTORY_MERGE_TAG)) onNotice(null);
    onChange(next, shown.read($writeText, { editor }));
  });

  // The rules begin again when the features change, and go over the text that is there.
  useIsomorphicLayoutEffect(() => {
    const stop = mergeRegister(
      keepAllowed(editor, allowed),
      registerMarkdownShortcuts(editor, shortcutsFor(allowed)),
      editor.registerCommand(
        FORMAT_TEXT_COMMAND,
        (format) => {
          const mark = textMarks.find((each) => each.format === format)?.mark;
          if (!mark || !allowed.has(mark)) return true;
          asked.current = mark;
          return false;
        },
        COMMAND_PRIORITY_LOW,
      ),
    );
    return stop;
  }, [editor, allowed]);

  useIsomorphicLayoutEffect(
    () =>
      mergeRegister(
        registerRichText(editor),
        registerList(editor),
        registerCodeIndentation(editor, 2),
        registerHistory(editor, createEmptyHistoryState(), 300),
        editor.registerUpdateListener(({ tags, dirtyElements, dirtyLeaves }) =>
          onUpdate(tags, dirtyElements.size > 0 || dirtyLeaves.size > 0),
        ),
        ...listenForKeys(editor, { free, latest }),
        editor.registerCommand(
          PASTE_COMMAND,
          (event) => {
            const data =
              "clipboardData" in event ? event.clipboardData : (event as InputEvent).dataTransfer;
            if (!data) return false;
            event.preventDefault();
            const files = [...data.files];
            if (files.length > 0 && !isPictureOfText(files, data)) {
              addPictures(files);
              return true;
            }
            const [html, text] = [data.getData("text/html"), data.getData("text/plain")];
            editor.update(() => $paste(html, text), { tag: PASTE_TAG });
            return true;
          },
          COMMAND_PRIORITY_LOW,
        ),
        // What a browser puts in by itself: a word of its spell checker, or something dropped.
        editor.registerCommand(
          CONTROLLED_TEXT_INSERTION_COMMAND,
          (given) => {
            const data = typeof given === "string" ? null : given.dataTransfer;
            if (!data || typeof given === "string") return false;
            const text = data.getData("text/plain");
            if (/Drop$|Yank$/.test(given.inputType)) {
              $addUpdateTag(PASTE_TAG);
              $paste(data.getData("text/html"), text);
            } else $getSelection()?.insertText(text || given.data || "");
            return true;
          },
          COMMAND_PRIORITY_LOW,
        ),
        // Lexical takes a drag from an editor by its own form, pictures with it. Any page can say so of its
        // drag, but none knows the key of the editor.
        editor.registerCommand(
          DRAGSTART_COMMAND,
          () => {
            dragged = editor.getKey();
            return false;
          },
          COMMAND_PRIORITY_LOW,
        ),
        editor.registerCommand(
          DROP_COMMAND,
          ({ dataTransfer }) => {
            const from = dataTransfer?.getData("application/x-lexical-drag");
            if (!from || dataTransfer?.files.length) return false;
            return !dragged || from.length > 99 || !from.includes(dragged);
          },
          COMMAND_PRIORITY_LOW,
        ),
        ...[COPY_COMMAND, CUT_COMMAND].map((command) =>
          editor.registerCommand(
            command,
            () => {
              for (const node of $getSelection()?.getNodes() ?? []) {
                if (node instanceof PictureNode && !node.getUpload()) copied.add(node.getSrc());
              }
              return false;
            },
            COMMAND_PRIORITY_LOW,
          ),
        ),
        editor.registerNodeTransform(PictureNode, (node) => {
          // By its address too: one on its way may be cut and put in again.
          const id = node.getUpload() ?? node.getSrc();
          const result = uploads.current.get(id);
          if (result) node.setPicture(result.src, result.alt ?? "");
          else if (result === null) node.remove();
          else if (uploads.current.has(id) && !node.getUpload()) node.setPicture(id, "", id);
        }),
        editor.registerCommand(
          DRAG_DROP_PASTE,
          (files) => {
            addPictures(files);
            return true;
          },
          COMMAND_PRIORITY_LOW,
        ),
        editor.registerCommand(
          DRAGOVER_COMMAND,
          (event) => {
            // Or the browser would open the file in the place of the page.
            if (event.dataTransfer?.types.includes("Files")) event.preventDefault();
            return false;
          },
          COMMAND_PRIORITY_LOW,
        ),
        editor.registerCommand(
          CAN_UNDO_COMMAND,
          (canUndo) => {
            store.set({ canUndo });
            return false;
          },
          COMMAND_PRIORITY_LOW,
        ),
        editor.registerCommand(
          CAN_REDO_COMMAND,
          (canRedo) => {
            store.set({ canRedo });
            return false;
          },
          COMMAND_PRIORITY_LOW,
        ),
      ),
    [editor, store, latest, onUpdate, addPictures, $paste],
  );

  const run = useStableCallback((command: RichTextCommand, value?: string | null): boolean => {
    if (!editor.isEditable()) return false;
    // Somebody who goes along the buttons with the keyboard stays there: the page's selection has to
    // follow the text, and some browsers move the focus with it.
    const root = editor.getRootElement();
    const from = document.activeElement;
    const onUpdate = () => {
      if (!root?.contains(document.activeElement) || root.contains(from)) return;
      if (from instanceof HTMLElement && from !== document.body)
        from.focus({ preventScroll: true });
      else root.blur();
    };
    if (command === "undo" || command === "redo") {
      const can = store.get()[command === "undo" ? "canUndo" : "canRedo"];
      editor.update(
        () =>
          void editor.dispatchCommand(command === "undo" ? UNDO_COMMAND : REDO_COMMAND, undefined),
        { onUpdate },
      );
      return can;
    }
    if (command !== "paragraph" && !allowed.has(command)) return false;
    let address: string | null = null;
    if (command === "link") {
      if (value === undefined) {
        options.askLink?.();
        return options.askLink !== undefined;
      }
      address = value ? typedAddress(value) : null;
      if (value && !address) return false;
    }
    editor.update(
      () => {
        if (!$getSelection()) $getRoot().selectEnd();
        const mark = textMarks.find((each) => each.mark === command);
        if (mark) {
          editor.dispatchCommand(FORMAT_TEXT_COMMAND, mark.format);
          return;
        }
        asked.current = command;
        if (command === "divider") {
          asked.current = null;
          $insertObject($create(DividerNode));
        } else if (command === "link") $setLink(address);
        else $setKind(editor, command as Kind);
      },
      { onUpdate },
    );
    return true;
  });

  return { editor, load, run };
}

/** Links what is selected, changes the link at the caret, or writes the address where neither is. */
function $setLink(address: string | null): void {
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

/** Shows which divider or picture is selected. */
function markSelected(editor: LexicalEditor): void {
  const root = editor.getRootElement();
  if (!root) return;
  const chosen = editor.getEditorState().read(
    () => {
      const selection = $getSelection();
      return $isNodeSelection(selection)
        ? selection.getNodes().map((node) => editor.getElementByKey(node.getKey()))
        : [];
    },
    { editor },
  );
  for (const element of root.querySelectorAll("[data-selected]")) {
    if (!chosen.includes(element as HTMLElement)) element.removeAttribute("data-selected");
  }
  for (const element of chosen) element?.setAttribute("data-selected", "");
}

function listenForKeys(
  editor: LexicalEditor,
  { free, latest }: { free: { current: boolean }; latest: () => Options },
) {
  /** Tab does again what it did, and nothing is said about it any longer. */
  const letGo = () => {
    free.current = false;
    latest().onNotice(null, true);
  };
  return [
    editor.registerCommand(INSERT_PARAGRAPH_COMMAND, $enterInCode, COMMAND_PRIORITY_LOW),
    editor.registerCommand(
      KEY_DOWN_COMMAND,
      (event) => {
        if (!/^(Tab|Escape|Shift)$/.test(event.key)) letGo();
        const mod = isApple() ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;
        if (!mod || event.altKey || event.shiftKey || event.key.toLowerCase() !== "k") return false;
        const { allowed, askLink } = latest();
        if (!askLink || !allowed.has("link")) return false;
        // Browsers have something of their own on it.
        event.preventDefault();
        askLink();
        return true;
      },
      COMMAND_PRIORITY_LOW,
    ),
    editor.registerCommand(
      KEY_ESCAPE_COMMAND,
      (event) => {
        if ($isTabTaken() && !free.current) {
          free.current = true;
          const { labels, onNotice, say } = latest();
          say(labels.tabFree);
          onNotice(labels.tabFree, true);
          // It is used up: a dialog around the text stays open.
          event.preventDefault();
          event.stopPropagation();
        }
        // Lexical would take the focus away.
        return true;
      },
      COMMAND_PRIORITY_LOW,
    ),
    editor.registerCommand(
      KEY_TAB_COMMAND,
      (event) => {
        // It leaves, and Lexical doesn't hear of it.
        if (free.current || !$isTabTaken()) return true;
        // Whoever sees the text has to know the way out as well. After the change, which clears it.
        $onUpdate(() => latest().onNotice(latest().labels.tabHint, true));
        const selection = $getSelection();
        if ($isRangeSelection(selection) && $isInCode(selection)) return false;
        event.preventDefault();
        $moveItem(editor, event.shiftKey);
        return true;
      },
      COMMAND_PRIORITY_NORMAL,
    ),
    editor.registerCommand(
      BLUR_COMMAND,
      () => {
        letGo();
        return false;
      },
      COMMAND_PRIORITY_LOW,
    ),
    editor.registerCommand(
      CLICK_COMMAND,
      (event) => {
        letGo();
        const target = event.target as Element;
        const link = target.closest?.("a");
        if (link && (event.metaKey || event.ctrlKey)) {
          window.open(link.href, "_blank", "noopener");
          return true;
        }
        if (target === editor.getRootElement()) return $clickBeside(editor, event);
        const node = $getNearestNodeFromDOMNode(target);
        if (!$isDecoratorNode(node)) return false;
        const selection = $createNodeSelection();
        selection.add(node.getKey());
        $setSelection(selection);
        return true;
      },
      COMMAND_PRIORITY_LOW,
    ),
  ];
}

const $isInCode = (selection: RangeSelection) =>
  $findMatchingParent(selection.anchor.getNode(), $isCodeNode) !== null;

const frameClasses = [
  "relative",
  fieldClasses.box,
  fieldClasses.frameStates,
  // A button in the frame has a ring of its own. Two would leave open which of them has the focus.
  "[&:has(:focus-visible):not(:has([data-slot=rich-text-content]:focus))]:ring-0",
];

/**
 * A field for text with headings, lists and links, for comments, articles and mails. Without children
 * it is a RichTextContent alone; put buttons beside one that call `useRichText`.
 */
export const RichTextEditor = forwardRef<HTMLElement, RichTextEditorProps>(function RichTextEditor(
  {
    value,
    defaultValue = "",
    onValueChange,
    format = "html",
    features = richTextFeatures,
    placeholder,
    minHeight = "6rem",
    maxHeight,
    onImagePaste,
    onLinkRequest,
    name,
    required = false,
    disabled = false,
    readOnly = false,
    form,
    size = "md",
    variant: ownVariant,
    labels: ownLabels,
    children,
    "aria-label": label,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
    "aria-invalid": invalid,
    ...props
  },
  forwardedRef,
) {
  const inherited = useContext(FieldVariantContext);
  const variant = ownVariant ?? inherited;
  const labels = useMemo(
    () => ({
      ...defaultLabels,
      ...ownLabels,
      names: { ...defaultLabels.names, ...ownLabels?.names },
    }),
    [ownLabels],
  );
  // By what is in it: a list that is written in the page is a new one at each render.
  const featureKey = richTextFeatures.filter((each) => features.includes(each)).join();
  const allowed = useMemo(
    () => new Set(featureKey.split(",").filter(Boolean) as RichTextFeature[]),
    [featureKey],
  );
  const [store] = useState(createStore);
  const { announce, region } = useAnnounce({ delay: 150 });
  const [notice, setNotice] = useState<Notice | null>(null);

  const { key, ref } = useFormReset<HTMLElement>(forwardedRef);
  const [current, setCurrent] = useResetValue(key, value, defaultValue);
  /** What the form gets: the text as the editor has it, once it has read it. */
  const [sent, setSent] = useState(current);
  /** The value that is in the editor, as it came or as it went out. */
  const seen = useRef<string | null>(null);
  /** Whether the owner has had the value that went out last. Another one is from elsewhere then. */
  const taken = useRef(true);
  /**
   * A value that came while an input method was at a word, which it would have broken. What the owner
   * makes of the text goes in afterwards. One from elsewhere doesn't know the word, and the text stays.
   */
  const late = useRef<"own" | "elsewhere" | null>(null);
  const [, again] = useState(0);
  const [ready, setReady] = useState(false);
  const content = useRef<HTMLElement | null>(null);

  const notify = (text: string | null, hint = false) => {
    if (text) setNotice({ text, hint });
    else setNotice((now) => (hint && !now?.hint ? now : null));
    if (text && !hint) announce(text);
  };

  const askLink = async (ask: NonNullable<typeof onLinkRequest>) => {
    try {
      const answer = await ask(store.get().link);
      if (answer !== null && answer !== undefined) run("link", answer || null);
    } finally {
      editor.focus();
    }
  };

  const { editor, load, run } = useLexical({
    allowed,
    format,
    store,
    labels,
    onImagePaste,
    say: announce,
    onNotice: notify,
    askLink: onLinkRequest && (() => void askLink(onLinkRequest)),
    onRest: () => {
      if (!late.current || editor.isComposing()) return false;
      const own = late.current === "own";
      late.current = null;
      if (own) again((count) => count + 1);
      return !own;
    },
    onChange: (next, text) => {
      seen.current = next;
      taken.current = false;
      setSent(next);
      setCurrent(next);
      onValueChange?.(next, { text });
    },
  });

  // In every render: an owner who keeps the old value takes the change back, as with an input.
  useIsomorphicLayoutEffect(() => {
    late.current = null;
    if (seen.current === current) {
      taken.current = true;
      return;
    }
    if (editor.isComposing()) {
      late.current = taken.current ? "elsewhere" : "own";
      return;
    }
    seen.current = current;
    setSent(load(current));
    setReady(true);
  });

  const setElement = useStableCallback((element: HTMLElement | null) => {
    content.current = element;
    editor.setRootElement(element);
  });

  const hintId = useId();
  const list = useMemo(() => [...allowed], [allowed]);
  const takesTab = allowed.has("bullets") || allowed.has("numbers") || allowed.has("codeblock");

  return usePart(
    "div",
    "rich-text-editor",
    cn(frameClasses, fieldVariants[variant]),
    {
      ...props,
      children: (
        <FormValue
          name={name}
          value={sent}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          form={form}
          focusRef={content}
        >
          {(field) => (
            <RichTextContext.Provider
              value={{
                editor,
                store,
                features: list,
                field,
                label,
                labelledBy,
                describedBy,
                invalid,
                readOnly,
                ready,
                fallback: ready ? "" : plainText(current, format),
                placeholder,
                hint: takesTab && !readOnly && !field.disabled ? labels.tabHint : null,
                hintId,
                notice,
                size,
                box: { minHeight, maxHeight },
                setElement,
                run,
              }}
            >
              {/* biome-ignore lint/a11y/noStaticElementInteractions: it only keeps the focus where it is */}
              <div onFocus={field.onFocus} onBlur={field.onBlur} onMouseDown={keepFocus}>
                {children ?? <RichTextContent />}
              </div>
              {region}
            </RichTextContext.Provider>
          )}
        </FormValue>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-size": size, "data-readonly": readOnly ? "" : undefined },
  );
});

/** A press on a button in the frame leaves the caret in the text, and a phone's keyboard open. */
function keepFocus(event: MouseEvent<HTMLElement>): void {
  const button = (event.target as Element).closest("button");
  if (button && !button.hasAttribute("aria-haspopup") && event.currentTarget.contains(button)) {
    event.preventDefault();
  }
}

const sizes: Record<FieldSize, string> = {
  sm: "px-2.5 py-1.5 [--field-text:1rem] sm:[--field-text:0.8125rem] pointer-coarse:[--field-text:1rem]",
  md: "px-3 py-2 [--field-text:1rem] sm:[--field-text:0.875rem] pointer-coarse:[--field-text:1rem]",
  lg: "px-4 py-2.5 [--field-text:1rem]",
};

/** The box of the text, its placeholder and what stands there before the editor is ready. */
const boxClasses =
  "w-full min-w-0 text-(length:--field-text)/relaxed whitespace-pre-wrap wrap-break-word [unicode-bidi:plaintext]";

const contentClasses = [
  "relative block overflow-y-auto focus-visible:outline-hidden",
  "selection:bg-primary selection:text-primary-foreground",
  // The room between blocks. Before a heading there is more, and before the first there is none.
  "[&>*]:mx-0 [&>*]:mb-0 [&>*]:mt-(--glowyx-rich-text-gap,0.75em) [&>:first-child]:[--glowyx-rich-text-gap:0px]",
  "[&>:is(h2,h3):not(:first-child)]:[--glowyx-rich-text-gap:1.1em]",
  "[&>:is(h2,h3)+*]:[--glowyx-rich-text-gap:0.4em]",
  "[&_:is(h2,h3)]:font-semibold [&_:is(h2,h3)]:leading-snug [&_:is(h2,h3)]:tracking-tight",
  "[&_h2]:text-[1.35em] [&_h3]:text-[1.125em]",
  "[&_strong]:font-semibold",
  "[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-3 [&_a]:decoration-[color-mix(in_oklab,currentColor_40%,transparent)] [&_a]:hover:decoration-current",
  "[&_:is(ul,ol)]:ps-[1.6em] [&_ul]:list-disc [&_ol]:list-decimal [&_ul_ul]:list-[circle] [&_li>:is(ul,ol)]:m-0",
  "[&_li]:my-[0.2em] [&_li::marker]:text-muted-foreground [&_li:has(>:is(ul,ol))]:list-none",
  "[&>blockquote]:border-s-2 [&>blockquote]:border-input [&>blockquote]:ps-[1em] [&>blockquote]:text-muted-foreground",
  // A step from the ground, whatever that is: the fill of a soft or a read-only field is muted too.
  "[--glowyx-rich-text-code:color-mix(in_oklab,var(--foreground)_7%,transparent)]",
  "[&_code]:bg-(--glowyx-rich-text-code) [&_code]:font-mono [&_code]:text-[0.9em]",
  "[&>*_code]:rounded-sm [&>*_code]:px-[0.3em] [&>*_code]:py-[0.1em]",
  "[&>code]:block [&>code]:rounded-md [&>code]:px-3 [&>code]:py-2.5 [&>code]:[tab-size:2]",
  "forced-colors:[&_code]:outline-1",
  "[&_hr]:my-0 [&_hr]:h-0 [&_hr]:border-0 [&_hr]:border-t [&_hr]:border-border",
  "[&>[data-slot=rich-text-divider]]:rounded-sm [&>[data-slot=rich-text-divider]]:py-2",
  "[&>[data-slot=rich-text-picture]]:w-fit [&>[data-slot=rich-text-picture]]:max-w-full [&>[data-slot=rich-text-picture]]:rounded-md",
  "[&_img]:block [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-md",
  "[&>[data-pending]]:animate-pulse [&>[data-pending]]:opacity-60 motion-reduce:[&>[data-pending]]:animate-none",
  "[&>[data-selected]]:outline-2 [&>[data-selected]]:outline-primary",
  // The caret beside a divider or a picture, where there is no line. It takes no room.
  "[&>[data-lexical-cursor]]:absolute [&>[data-lexical-cursor]]:mt-0 [&>[data-lexical-cursor]]:w-5 [&>[data-lexical-cursor]]:border-current [&>[data-lexical-cursor]]:border-t",
  "[&>[data-lexical-cursor]]:animate-pulse motion-reduce:[&>[data-lexical-cursor]]:animate-none",
  "[&>[data-lexical-cursor]:first-child+*]:[--glowyx-rich-text-gap:0px]",
  // On paper nobody can scroll.
  "print:max-h-none!",
];

export type RichTextContentProps = Omit<PartProps<"div">, "children" | "contentEditable">;

/** The text itself, with the placeholder and, below it, a word about what couldn't be done. */
export const RichTextContent = forwardRef<HTMLElement, RichTextContentProps>(
  function RichTextContent({ style, ...props }, forwardedRef) {
    const {
      editor,
      store,
      field,
      label,
      labelledBy,
      describedBy,
      invalid,
      readOnly,
      ready,
      fallback,
      placeholder,
      hint,
      hintId,
      notice,
      size,
      box,
      setElement,
    } = useEditor("RichTextContent");
    const { bare } = useSyncExternalStore(store.subscribe, store.get, () => nothing);
    const ref = useMergedRefs<HTMLElement>(setElement, forwardedRef);
    const { disabled } = field;
    const editable = !disabled && !readOnly;

    useIsomorphicLayoutEffect(() => {
      editor.setEditable(editable);
    }, [editor, editable]);

    const text = usePart(
      "div",
      "rich-text-content",
      cn(
        boxClasses,
        sizes[size],
        contentClasses,
        !ready && "hidden",
        disabled && "cursor-not-allowed",
      ),
      { ...props, style: { ...box, ...style } },
      ref as ForwardedRef<HTMLElement>,
      {
        id: field.id,
        role: "textbox",
        "aria-multiline": true,
        "aria-label": label,
        "aria-labelledby": labelledBy ?? field["aria-labelledby"],
        "aria-describedby":
          [describedBy, field["aria-describedby"], hint ? hintId : undefined]
            .filter(Boolean)
            .join(" ") || undefined,
        "aria-invalid": field["aria-invalid"] ?? invalid,
        "aria-required": field["aria-required"],
        "aria-readonly": readOnly || undefined,
        "aria-disabled": disabled || undefined,
        "aria-placeholder": placeholder,
        contentEditable: editable,
        // Lexical writes in here, and React has nothing in it.
        suppressContentEditableWarning: true,
        // A read-only text can be reached to be read and scrolled, as a read-only input.
        tabIndex: disabled ? undefined : 0,
        spellCheck: true,
      },
    );

    return (
      // Without a class and a slot: the frame around it is the part that shows the focus.
      <div style={{ position: "relative" }}>
        {ready && bare && placeholder && (
          <p
            aria-hidden="true"
            data-slot="rich-text-placeholder"
            className={cn(
              "pointer-events-none absolute inset-x-0 top-0 m-0 select-none text-muted-foreground",
              boxClasses,
              sizes[size],
            )}
          >
            {placeholder}
          </p>
        )}
        {!ready && (
          <div
            data-slot="rich-text-fallback"
            className={cn(
              boxClasses,
              sizes[size],
              "overflow-y-auto",
              !fallback && "text-muted-foreground",
            )}
            style={box}
          >
            {fallback || placeholder}
          </div>
        )}
        {text}
        {hint && (
          <span hidden id={hintId} data-slot="rich-text-hint">
            {hint}
          </span>
        )}
        {notice && (
          <p
            data-slot="rich-text-notice"
            className={cn(
              "m-0 border-border border-t px-3 py-1.5 text-sm wrap-break-word",
              notice.hint ? "text-muted-foreground" : "text-destructive",
            )}
          >
            {notice.text}
          </p>
        )}
      </div>
    );
  },
);
