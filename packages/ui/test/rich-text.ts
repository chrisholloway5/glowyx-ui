import { registerList } from "@lexical/list";
import { registerRichText } from "@lexical/rich-text";
import { $getRoot, createEditor, type LexicalEditor, type RangeSelection } from "lexical";
import { richTextFeatures } from "../src/components/ui/rich-text-editor.js";
import {
  $writeHtml,
  keepAllowed,
  type RichTextAddition,
  type RichTextFeature,
  richTextNodes,
} from "../src/lib/rich-text-format.js";
import { $appendBlocks, $readHtml, $readJson } from "../src/lib/rich-text-read.js";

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
