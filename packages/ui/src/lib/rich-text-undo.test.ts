import { registerRichText } from "@lexical/rich-text";
import {
  $getRoot,
  createEditor,
  INSERT_PARAGRAPH_COMMAND,
  REMOVE_TEXT_COMMAND,
  UNDO_COMMAND,
} from "lexical";
import { expect, it } from "vitest";
import { richTextFeatures } from "../components/ui/rich-text-editor.js";
import { $setLink } from "./rich-text-commands.js";
import { $writeHtml, richTextNodes } from "./rich-text-format.js";
import { $appendBlocks, $readHtml } from "./rich-text-read.js";
import { registerUndo } from "./rich-text-undo.js";

const discrete = { discrete: true } as const;

function open(html: string) {
  const editor = createEditor({ nodes: richTextNodes });
  registerRichText(editor);
  registerUndo(editor);
  editor.update(
    () => $appendBlocks($readHtml(html, { allowed: new Set(richTextFeatures), pictures: true })),
    discrete,
  );
  /** Selects from the end of the first text to `to` in the last. */
  const select = (to: number | null) =>
    editor.update(() => {
      const texts = $getRoot().getAllTextNodes();
      const selection = texts[0]?.selectEnd();
      if (to !== null) selection?.focus.set(texts.at(-1)?.getKey() ?? "", to, "text");
    }, discrete);
  const written = () => editor.getEditorState().read($writeHtml);
  const undo = () =>
    editor.update(() => void editor.dispatchCommand(UNDO_COMMAND, undefined), discrete);
  return { editor, select, written, undo };
}
const link = '<a href="https://example.com/a">b</a>';

it("takes back an Enter before a link", () => {
  const { editor, select, written, undo } = open(`<p>a${link}</p>`);
  select(null);
  editor.update(() => void editor.dispatchCommand(INSERT_PARAGRAPH_COMMAND, undefined), discrete);
  expect(written()).toBe(`<p>a</p><p>${link}</p>`);
  undo();
  expect(written()).toBe(`<p>a${link}</p>`);
});

it("takes back that two lines were joined at a link", () => {
  const { editor, select, written, undo } = open(`<p>a</p><p>${link}</p>`);
  select(0);
  editor.update(() => void editor.dispatchCommand(REMOVE_TEXT_COMMAND, null), discrete);
  expect(written()).toBe(`<p>a${link}</p>`);
  undo();
  expect(written()).toBe(`<p>a</p><p>${link}</p>`);
});

it("takes back another address of a link", () => {
  const { editor, select, written, undo } = open(`<p>${link}</p>`);
  select(null);
  editor.update(() => $setLink("https://example.com/c"), discrete);
  expect(written()).toBe(`<p>${link.replace("/a", "/c")}</p>`);
  undo();
  expect(written()).toBe(`<p>${link}</p>`);
});

it("takes letters that were typed one after the other as one step", () => {
  const { editor, select, written, undo } = open("<p>a</p>");
  for (const letter of "bcd") {
    if (letter === "b") select(null);
    editor.update(() => void $getRoot().selectEnd().insertText(letter), discrete);
  }
  expect(written()).toBe("<p>abcd</p>");
  undo();
  expect(written()).toBe("<p>a</p>");
});
