import { registerList } from "@lexical/list";
import { registerRichText } from "@lexical/rich-text";
import {
  $create,
  $getRoot,
  createEditor,
  DecoratorNode,
  ElementNode,
  type LexicalEditor,
  type RangeSelection,
  TextNode,
} from "lexical";
import { richTextFeatures } from "../src/components/ui/rich-text-editor.js";
import {
  $writeHtml,
  keepAllowed,
  type RichTextAddition,
  type RichTextFeature,
  richTextNodes,
} from "../src/lib/rich-text-format.js";
import { $appendBlocks, $readHtml, $readJson } from "../src/lib/rich-text-read.js";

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
/** Nodes that an app may add: in a line and around one, of a line and between them, with an end and without. */
export const additions: RichTextAddition[] = [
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

interface Options {
  features?: readonly RichTextFeature[];
  json?: boolean;
  additions?: readonly RichTextAddition[];
}

/** An editor with a text in it, without a page around it. */
export function editorOf(
  text: string,
  { features = richTextFeatures, json = false, additions = [] }: Options = {},
): LexicalEditor {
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
  return editor;
}

/** What the editor makes of a text. */
export function through(text: string, options: Options = {}): string {
  const editor = editorOf(text, options);
  return editor.getEditorState().read(() => $writeHtml(options.additions), { editor });
}

const discrete = { discrete: true } as const;

/** Puts the caret where a "|" stands in the text, or a selection between two of them. */
export function $chooseMarked(): void {
  let selection: RangeSelection | null = null;
  for (const node of $getRoot().getAllTextNodes()) {
    while (node.getTextContent().includes("|")) {
      const at = node.getTextContent().indexOf("|");
      node.spliceText(at, 1, "");
      if (selection) selection.focus.set(node.getKey(), at, "text");
      else selection = node.select(at, at);
    }
  }
}

/** What `run` makes of a text, with the caret where a "|" stands. */
export function after(
  html: string,
  run: (editor: LexicalEditor) => void,
  options: Options = {},
): string {
  const editor = editorOf(html, options);
  registerRichText(editor);
  registerList(editor);
  editor.update($chooseMarked, discrete);
  editor.update(() => run(editor), discrete);
  editor.update(() => $getRoot().getAllTextNodes(), discrete);
  return editor.getEditorState().read(() => $writeHtml(options.additions), { editor });
}
