import { $create, DecoratorNode, ElementNode, TextNode } from "lexical";
import { describe, expect, it } from "vitest";
import { through } from "../../test/rich-text.js";
import { linkAddress, pictureAddress, type RichTextAddition } from "./rich-text-format.js";

describe("an address", () => {
  it("is checked as a browser reads it", () => {
    const svg = "image/svg+xml,<svg onload='alert(1)'/>";
    for (const address of [`da\nta:${svg}`, `\u0001data:${svg}`, " \tDATA:text/html,x"]) {
      expect(pictureAddress(address), JSON.stringify(address)).toBeNull();
    }
    expect(pictureAddress("DATA:image/png;base64,AAAA")).toBe("data:image/png;base64,AAAA");
  });

  it("has nothing in front that another program may cut off", () => {
    for (const address of ["\u00a0javascript:alert(1)", "\ufeffjavascript:x", "a b:c"]) {
      expect(linkAddress(address), JSON.stringify(address)).toBeNull();
      expect(pictureAddress(address), JSON.stringify(address)).toBeNull();
    }
    for (const address of ["/a:b", "?a:b", "#a:b", "help/a:b", "mailto:ines@example.com"]) {
      expect(linkAddress(address)).toBe(address);
    }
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
  class NoteNode extends ElementNode {
    $config() {
      return this.config("note", { extends: ElementNode });
    }
  }
  class SmileyNode extends DecoratorNode<null> {
    $config() {
      return this.config("smiley", { extends: DecoratorNode });
    }
    isInline() {
      return true;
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
      $read: (element) => (element.localName === "video" ? $create(VideoNode) : null),
      $write: () => ({ tag: "video" }),
    },
    {
      node: NoteNode,
      $read: (element) => (element.localName === "aside" ? $create(NoteNode) : null),
      $write: () => ({ tag: "aside" }),
    },
    {
      node: SmileyNode,
      $read: (element) => (element.className === "smiley" ? $create(SmileyNode) : null),
      $write: () => ({ tag: "img", attributes: { class: "smiley" } }),
    },
  ];

  it("goes out as it came in, and its words are escaped", () => {
    for (const html of [
      '<p>Ask <strong><span data-person="1">@Ines &lt;b&gt;</span></strong> now</p>',
      '<p>a <mark>b <a href="https://example.com">c</a> <em>d</em> </mark>e</p>',
      "<p>a</p><video></video><p>b</p>",
      '<ul><li><span data-person="&quot;&gt;x">y</span></li></ul>',
      "<video></video>",
    ]) {
      expect(through(html, { additions })).toBe(html);
    }
  });

  it("has no end where nothing can stand in it", () => {
    const html = '<p>a <img class="smiley"> b</p>';
    expect(through(html, { additions })).toBe(html);
  });

  it("keeps lines apart, and gives a picture and a video room after it", () => {
    const image = '<img src="https://example.com/a.png" alt="A">';
    expect(
      through(`<aside><p>a</p>${image}<ul><li>b</li><li>c</li></ul><h2>d</h2></aside>`, {
        additions,
      }),
    ).toBe(`<aside>a<br>b<br>c<br>d</aside>${image}`);
    expect(through("<ul><li>a<video></video>b</li></ul>", { additions })).toBe(
      "<ul><li>a<br>b</li></ul><video></video>",
    );
  });

  it("is nothing when no letter is left in it", () => {
    expect(through("<p><mark></mark></p>", { additions })).toBe("");
    expect(through("<aside></aside>", { additions })).toBe("<aside><br></aside>");
  });

  it("isn't read where nobody sees it", () => {
    expect(through('<p>a<mark hidden="">b</mark></p>', { additions })).toBe("<p>a</p>");
  });

  it("isn't there for an editor that doesn't know it", () => {
    expect(through('<p>Ask <span data-person="1">@Ines</span> <mark>now</mark></p>')).toBe(
      "<p>Ask @Ines now</p>",
    );
  });
});
