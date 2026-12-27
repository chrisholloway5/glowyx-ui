import { $getRoot, $isDecoratorNode, $isElementNode, createEditor } from "lexical";
import { describe, expect, it } from "vitest";
import { richTextFeatures } from "../components/ui/rich-text-editor.js";
import {
  $readHtml,
  $writeHtml,
  keepAllowed,
  type RichTextFeature,
  richTextNodes,
} from "./rich-text-format.js";

/** What the editor makes of a text, without a page around it. */
function through(html: string, features: readonly RichTextFeature[] = richTextFeatures): string {
  const allowed = new Set(features);
  const editor = createEditor({
    nodes: richTextNodes,
    onError: (error) => {
      throw error;
    },
  });
  keepAllowed(editor, allowed);
  editor.update(
    () => {
      const nodes = $readHtml(html, { allowed, pictures: true });
      $getRoot().append(...nodes.filter((node) => $isElementNode(node) || $isDecoratorNode(node)));
    },
    { discrete: true },
  );
  return editor.getEditorState().read($writeHtml);
}

const item = (level: number, marker: string, words: string) =>
  `<p class=MsoListParagraph style='margin-left:${level * 36}pt;mso-list:l0 level${level} lfo1'><![if !supportLists]><span style='mso-list:Ignore'>${marker}<span>&nbsp;&nbsp;</span></span><![endif]>${words}<o:p></o:p></p>`;

describe("what a word processor copies", () => {
  it("keeps the levels of a list", () => {
    expect(
      through(
        item(1, "·", "Tools") +
          item(2, "o", "Spade") +
          item(2, "o", "Rake") +
          item(3, "§", "Wood") +
          item(1, "·", "Seeds"),
      ),
    ).toBe(
      "<ul><li>Tools<ul><li>Spade</li><li>Rake<ul><li>Wood</li></ul></li></ul></li><li>Seeds</li></ul>",
    );
  });

  it("puts numbers under points, and begins again below another paragraph", () => {
    expect(
      through(
        `${item(1, "·", "Dig")}${item(2, "a.", "Deep")}${item(2, "b.", "Wide")}<p>Then</p>${item(3, "o", "Rest")}`,
      ),
    ).toBe(
      "<ul><li>Dig<ol><li>Deep</li><li>Wide</li></ol></li></ul><p>Then</p><ul><li>Rest</li></ul>",
    );
  });

  it("leaves out what the program says about itself", () => {
    expect(through("<xml><w:Author>Ines</w:Author></xml><p>Dig<o:p></o:p></p>")).toBe("<p>Dig</p>");
  });
});

describe("a list", () => {
  it("begins with a number that a list can have", () => {
    expect(through('<ol start="99999999999999999999"><li>a</li></ol>')).toBe("<ol><li>a</li></ol>");
    expect(through('<ol start="-3"><li>a</li></ol>')).toBe('<ol start="-3"><li>a</li></ol>');
  });
});

describe("a picture", () => {
  it("has an address on the web, or is a picture itself", () => {
    const image = (src: string) => through(`<img src="${src}" alt="A rose">`);
    expect(image("https://example.com/a.jpg")).toContain("https://example.com/a.jpg");
    expect(image("data:image/png;base64,AAAA")).toContain("data:image/png;base64,AAAA");
    for (const src of [
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "data:image/svg+xml,<svg onload='alert(1)'/>",
      "vbscript:x",
    ]) {
      expect(image(src), src).toBe("");
    }
  });
});
