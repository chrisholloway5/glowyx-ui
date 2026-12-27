import { $create, createEditor, DecoratorNode, ElementNode, TextNode } from "lexical";
import { describe, expect, it } from "vitest";
import { quickest } from "../../test/quickest.js";
import { richTextFeatures } from "../components/ui/rich-text-editor.js";
import {
  $writeHtml,
  keepAllowed,
  type RichTextAddition,
  type RichTextFeature,
  richTextNodes,
} from "./rich-text-format.js";
import { plainText } from "./rich-text-letters.js";
import { $appendBlocks, $readHtml, $readJson } from "./rich-text-read.js";

/** What the editor makes of a text, without a page around it. */
function through(
  text: string,
  {
    features = richTextFeatures,
    json = false,
    additions = [],
  }: { features?: readonly RichTextFeature[]; json?: boolean; additions?: RichTextAddition[] } = {},
): string {
  const allowed = new Set(features);
  const editor = createEditor({
    nodes: [...richTextNodes, ...additions.map(({ node }) => node)],
    onError: (error) => {
      throw error;
    },
  });
  keepAllowed(editor, allowed);
  editor.update(
    () => {
      $appendBlocks(
        json ? $readJson(text) : $readHtml(text, { allowed, pictures: true, additions }),
      );
    },
    { discrete: true },
  );
  return editor.getEditorState().read(() => $writeHtml(additions));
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

it("keeps the empty lines at both ends of code", () => {
  const code = "<pre><code>\n\na\n\n</code></pre>";
  expect(through(code)).toBe(code);
});

it("leaves out of code what doesn't show either", () => {
  expect(through("<pre>a<script>x</script><br>b</pre>")).toBe("<pre><code>a\nb</code></pre>");
});

it("writes no mark around nothing", () => {
  expect(through("<p>a<b> </b></p>")).toBe("<p>a</p>");
  expect(through("<p>a <i> <br></i></p>")).toBe("<p>a</p>");
});

describe("a list", () => {
  it("keeps an empty item before a list in a list", () => {
    const list = "<ul><li></li><li><br><ol><li>a</li></ol></li></ul>";
    expect(through(list)).toBe(list);
  });

  it("keeps what stands in it without an item", () => {
    expect(
      through("<ul> <li>a</li> b <b>c</b><ul><li>d</li></ul> <!-- x --> <li></li> </ul>"),
    ).toBe("<ul><li>a</li><li>b <strong>c</strong><ul><li>d</li></ul></li><li></li></ul>");
  });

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

  it("comes after the list that it stands in", () => {
    const image = '<img src="https://example.com/a.jpg" alt="A">';
    expect(through(`<ul><li>a${image}b</li><li>c<ol><li>d${image}</li></ol></li></ul>`)).toBe(
      `<ul><li>a<br>b</li><li>c<ol><li>d</li></ol></li></ul>${image}${image}`,
    );
  });
});

describe("Lexical's JSON", () => {
  const json = (...children: object[]) => JSON.stringify({ root: { type: "root", children } });
  const letters = (text: string) => ({ type: "text", version: 1, text });

  it("may have letters and links outside of a paragraph", () => {
    const link = { type: "link", version: 1, url: "javascript:x", children: [letters("two")] };
    const block = { type: "paragraph", version: 1, children: [letters("three")] };
    expect(through(json(letters("one "), link, block), { json: true })).toBe(
      "<p>one two</p><p>three</p>",
    );
  });

  it("can't bring class names along as the language of code", () => {
    const code = (language: string) =>
      through(json({ type: "code", version: 1, language, children: [letters("x")] }), {
        json: true,
      });
    expect(code("c++")).toBe('<pre><code class="language-c++">x</code></pre>');
    expect(code("ts fixed inset-0")).toBe("<pre><code>x</code></pre>");
  });
});

describe("a node of somebody else's", () => {
  class MentionNode extends TextNode {
    __person = "";
    $config() {
      return this.config("mention", { extends: TextNode });
    }
    afterCloneFrom(from: this) {
      super.afterCloneFrom(from);
      this.__person = from.__person;
    }
  }
  class MarkNode extends ElementNode {
    $config() {
      return this.config("comment", { extends: ElementNode });
    }
    isInline() {
      return true;
    }
    createDOM() {
      return document.createElement("mark");
    }
  }
  class VideoNode extends DecoratorNode<null> {
    $config() {
      return this.config("video", { extends: DecoratorNode });
    }
    isInline() {
      return false;
    }
  }
  const additions: RichTextAddition[] = [
    {
      node: MentionNode,
      $read(element) {
        const person = element.dataset.person;
        if (!person) return null;
        const node = $create(MentionNode).setTextContent(element.textContent ?? "");
        node.__person = person;
        return node;
      },
      $write: (node) => ({
        tag: "span",
        attributes: { "data-person": (node as MentionNode).__person },
        text: node.getTextContent(),
      }),
    },
    {
      node: MarkNode,
      $read: (element) => (element.localName === "mark" ? $create(MarkNode) : null),
      $write: () => ({ tag: "mark" }),
    },
    {
      node: VideoNode,
      $read: (element) => (element.localName === "my-video" ? $create(VideoNode) : null),
      $write: () => ({ tag: "my-video" }),
    },
  ];

  it("goes out as it came in, and its words are escaped", () => {
    for (const html of [
      '<p>Ask <strong><span data-person="1">@Ines &lt;b&gt;</span></strong> now</p>',
      '<p>a <mark>b <a href="https://example.com">c</a> <em>d</em> </mark>e</p>',
      "<p>a</p><my-video></my-video><p>b</p>",
      '<ul><li><span data-person="&quot;&gt;x">y</span></li></ul>',
      "<my-video></my-video>",
    ]) {
      expect(through(html, { additions })).toBe(html);
    }
  });

  it("isn't there for an editor that doesn't know it", () => {
    expect(through('<p>Ask <span data-person="1">@Ines</span> <mark>now</mark></p>')).toBe(
      "<p>Ask @Ines now</p>",
    );
  });
});

describe("the letters alone", () => {
  it("are those that a browser shows", () => {
    expect(plainText("<p>1 < 2 &amp; 3 > 2</p><p>x&#x1F41D;y&apos;s</p>", "html")).toBe(
      "1 < 2 & 3 > 2\nx🐝y's",
    );
    expect(plainText("a<!-- > b --><style>p{}</style><SCRIPT>x</p>y</SCRIPT >c", "html")).toBe(
      "ac",
    );
    // Only what is written twice comes out as a sign.
    expect(plainText("&amp;lt;b&amp;gt;", "html")).toBe("&lt;b&gt;");
  });

  it("have no half signs, and nothing that belongs to JavaScript", () => {
    expect(plainText("a&#xD800;b&#0;c&#x110000;d&#99999999999999999999;", "html")).toBe(
      "a\ufffdb\ufffdc\ufffdd\ufffd",
    );
    expect(plainText("&constructor;&toString;", "html")).toBe("&constructor;&toString;");
  });

  it.each(["<script", "<!--", "<", "</p ", "<p", "&", "&#", "<p title='"])(
    "come at once from a text that repeats %s",
    (part) => {
      const long = part.repeat(200_000 / part.length);
      expect(quickest(500, () => void plainText(long, "html"))).toBeLessThan(500);
    },
  );
});

it("reads a long row of spaces at once", () => {
  const html = `<p style="white-space:pre">a${" ".repeat(50_000)}b </p>`;
  expect(quickest(1000, () => void through(html))).toBeLessThan(1000);
});
