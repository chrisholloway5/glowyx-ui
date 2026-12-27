import { createEditor, type LexicalEditor } from "lexical";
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
