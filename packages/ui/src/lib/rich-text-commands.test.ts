import { registerList } from "@lexical/list";
import { registerRichText } from "@lexical/rich-text";
import {
  $create,
  $getRoot,
  $getSelection,
  createEditor,
  type LexicalEditor,
  type RangeSelection,
} from "lexical";
import { describe, expect, it } from "vitest";
import { richTextFeatures } from "../components/ui/rich-text-editor.js";
import { $insertObject, $setLink } from "./rich-text-commands.js";
import { $writeHtml, DividerNode, keepAllowed, richTextNodes } from "./rich-text-format.js";
import { $paste } from "./rich-text-paste.js";
import { $appendBlocks, $readHtml } from "./rich-text-read.js";

const allowed = new Set(richTextFeatures);

/** What `run` makes of a text, with the caret where a "|" stands. */
function after(html: string, run: (editor: LexicalEditor) => void): string {
  const editor = createEditor({
    nodes: richTextNodes,
    onError: (error) => {
      throw error;
    },
  });
  registerRichText(editor);
  registerList(editor);
  keepAllowed(editor, allowed);
  const discrete = { discrete: true } as const;
  editor.update(() => {
    $appendBlocks($readHtml(html, { allowed, pictures: true }));
    for (const node of $getRoot().getAllTextNodes()) {
      const at = node.getTextContent().indexOf("|");
      if (at >= 0) node.spliceText(at, 1, "").select(at, at);
    }
  }, discrete);
  editor.update(() => run(editor), discrete);
  editor.update(() => $getRoot().getAllTextNodes(), discrete);
  return editor.getEditorState().read($writeHtml);
}

describe("pasted blocks", () => {
  const list = "<ul><li>a<ul><li>de|ep</li><li>x</li></ul></li></ul>";

  it("become items in a list within a list", () => {
    const html = "<p>one</p><h2>two</h2><p>three</p>";
    const out = after(list, () => void $paste(html, "", { allowed, pictures: true }));
    expect(
      out
        .replace(/<[^>]*>/g, " ")
        .trim()
        .split(/\s+/),
    ).toEqual(["a", "deone", "two", "threeep", "x"]);
  });
});

describe("a divider or a picture", () => {
  it.each([
    ["<p>on|e</p>", "<p>on</p><hr><p>e</p>"],
    ["<p>one|</p>", "<p>one</p><hr><p><br></p>"],
    ["<p>|one</p>", "<hr><p>one</p>"],
    ["<p>|</p>", "<hr><p><br></p>"],
    ["<p>a</p><p>|</p><p>b</p>", "<p>a</p><hr><p>b</p>"],
    ["<ul><li>a</li><li>|</li></ul>", "<ul><li>a</li></ul><hr><p><br></p>"],
    ["<ul><li>a</li><li>|b</li></ul>", "<ul><li>a</li></ul><hr><ul><li>b</li></ul>"],
    ["<h2>on|e</h2>", "<h2>on</h2><hr><h2>e</h2>"],
    ["<blockquote>on|e</blockquote>", "<blockquote>on</blockquote><hr><blockquote>e</blockquote>"],
    ["<pre>on|e\ntwo</pre>", "<pre><code>on</code></pre><hr><pre><code>e\ntwo</code></pre>"],
    [
      "<ul><li>on|e</li><li>two</li></ul>",
      "<ul><li>on</li></ul><hr><ul><li>e</li><li>two</li></ul>",
    ],
    [
      "<ul><li>a<ul><li>de|ep</li><li>x</li></ul></li><li>b</li></ul>",
      "<ul><li>a<ul><li>de</li></ul></li></ul><hr><ul><li><ul><li>ep</li><li>x</li></ul></li><li>b</li></ul>",
    ],
    [
      '<p>a <a href="https://example.com">on|e</a></p>',
      '<p>a <a href="https://example.com">on</a></p><hr><p><a href="https://example.com">e</a></p>',
    ],
  ])("splits %s", (html, wanted) => {
    expect(after(html, () => $insertObject($create(DividerNode)))).toBe(wanted);
  });
});

it("puts no empty link beside a selection without letters", () => {
  const picture = '<img src="https://example.com/c.png" alt="C">';
  const text = `<p>a</p>${picture}<p>b</p>`;
  const out = after(text, () => {
    const [before, behind] = $getRoot().getAllTextNodes();
    const selection = $getRoot().select(0, 0);
    selection.anchor.set(before?.getKey() ?? "", 1, "text");
    selection.focus.set(behind?.getKey() ?? "", 0, "text");
    $setLink("https://example.com/b");
  });
  expect(out).toBe(text);
});

it("writes no link around a space at the end", () => {
  const out = after("<p>a|</p>", () => {
    const selection = $getSelection() as RangeSelection;
    selection.insertText(" ");
    selection.anchor.offset -= 1;
    $setLink("https://example.com/b");
  });
  expect(out).toBe("<p>a</p>");
});
