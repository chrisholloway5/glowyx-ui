import { $create, DecoratorNode, ElementNode, TextNode } from "lexical";
import { describe, expect, it } from "vitest";
import { through } from "../../test/rich-text.js";
import type { RichTextAddition } from "./rich-text-format.js";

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
