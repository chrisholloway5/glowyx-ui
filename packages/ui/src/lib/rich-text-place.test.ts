import {
  $createTextNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  $isTextNode,
  type LexicalEditor,
} from "lexical";
import { describe, expect, it } from "vitest";
import { $chooseMarked, editorOf } from "../../test/rich-text.js";
import { richTextFeatures } from "../components/ui/rich-text-editor.js";
import { $createPicture, $writeHtml } from "./rich-text-format.js";
import { $keepPlace, $putPlace } from "./rich-text-place.js";
import { $appendBlocks, $readHtml } from "./rich-text-read.js";

const discrete = { discrete: true } as const;
const options = { allowed: new Set(richTextFeatures), pictures: true };

/** Brings another text in, with a "|" where the caret or the selection is afterwards. */
function given(before: string, next: string): string {
  const editor = editorOf(before);
  editor.update($chooseMarked, discrete);
  editor.update(() => {
    const place = $keepPlace();
    $getRoot().clear();
    $appendBlocks($readHtml(next, options));
    $putPlace(place);
  }, discrete);
  return marked(editor);
}

function marked(editor: LexicalEditor): string {
  editor.update(() => {
    const selection = $getSelection();
    if (!$isRangeSelection(selection)) return;
    const { anchor, focus } = selection;
    for (const point of selection.isCollapsed() ? [focus] : [focus, anchor]) {
      const node = point.getNode();
      if ($isTextNode(node)) node.spliceText(point.offset, 0, "|");
      else node.splice(point.offset, 0, [$createTextNode("|")]);
    }
  }, discrete);
  return editor.getEditorState().read(() => $writeHtml(), { editor });
}

describe("the caret", () => {
  it.each([
    ["a word before it", "<p>Dig ou|t</p>", "<p>Please dig out</p>", "<p>Please dig ou|t</p>"],
    ["a word after it", "<p>Dig| out</p>", "<p>Dig out now</p>", "<p>Dig| out now</p>"],
    [
      "a line before it",
      "<p>Dig| out</p>",
      "<h2>Plan</h2><p>Dig out</p>",
      "<h2>Plan</h2><p>Dig| out</p>",
    ],
    [
      "both sides",
      "<p>Dig the ro|ots out</p>",
      "<p>A: Dig the roots out!</p>",
      "<p>A: Dig the ro|ots out!</p>",
    ],
    ["its own words", "<p>One tw|o</p>", "<p>One</p>", "<p>One|</p>"],
    ["everything", "<p>One tw|o</p>", "", "<p>|</p>"],
    [
      "nothing but its marks",
      "<p>One tw|o</p>",
      "<p>One <strong>two</strong></p>",
      "<p>One <strong>tw|o</strong></p>",
    ],
  ])("stays when %s changes", (_, before, next, then) => {
    expect(given(before, next)).toBe(then);
  });

  it("keeps the space that was just typed, which the value doesn't have", () => {
    expect(given("<p>One |</p>", "<p>One</p>")).toBe("<p>One |</p>");
  });

  it("isn't there when it wasn't before", () => {
    expect(given("<p>One</p>", "<p>Two</p>")).toBe("<p>Two</p>");
  });
});

it("keeps both ends of a selection", () => {
  expect(given("<p>Dig |the roots| out</p>", "<p>Now dig the roots out</p>")).toBe(
    "<p>Now dig |the roots| out</p>",
  );
});

it("keeps a picture that is still on its way, below the same words", () => {
  const editor = editorOf("<p>One</p><p>Two</p>");
  const $pictures = () =>
    $getRoot()
      .getChildren()
      .map((node) => (node.getType() === "paragraph" ? node.getTextContent() : node.getType()));
  editor.update(
    () =>
      void $getRoot()
        .getFirstChildOrThrow()
        .insertAfter($createPicture("blob:x", "", "1")),
    discrete,
  );
  let kept: string[] = [];
  editor.update(() => {
    const place = $keepPlace();
    $getRoot().clear();
    $appendBlocks($readHtml("<p>Zero</p><p>One</p><p>Two!</p>", options));
    $putPlace(place);
    kept = $pictures();
  }, discrete);
  expect(kept).toEqual(["Zero", "One", expect.stringMatching(/picture|image/), "Two!"]);
});
