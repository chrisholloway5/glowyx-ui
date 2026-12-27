/**
 * Puts what a clipboard or a drop brings into the text of the rich text editor. Runs in an update of
 * the editor.
 */
import { $isCodeNode } from "@lexical/code-core";
import { $createLinkNode } from "@lexical/link";
import {
  $createLineBreakNode,
  $createParagraphNode,
  $createTextNode,
  $findMatchingParent,
  $getNearestNodeFromDOMNode,
  $getRoot,
  $getSelection,
  $insertNodes,
  $isDecoratorNode,
  $isElementNode,
  $isParagraphNode,
  $isRangeSelection,
} from "lexical";
import { $beginInside, $setLink } from "./rich-text-commands.js";
import { pastedAddress } from "./rich-text-format.js";
import { plainText } from "./rich-text-letters.js";
import { $readHtml, isInlineHtml, type ReadOptions } from "./rich-text-read.js";

/** Puts the caret where something was dropped: behind an object, or at the end where nothing is. */
export function $selectPoint({ clientX, clientY }: DragEvent): void {
  const selection = $getRoot().selectEnd();
  // Firefox has the first alone, Safari until version 26 the second.
  const at = document.caretPositionFromPoint?.(clientX, clientY);
  const range = at
    ? new StaticRange({
        startContainer: at.offsetNode,
        startOffset: at.offset,
        endContainer: at.offsetNode,
        endOffset: at.offset,
      })
    : document.caretRangeFromPoint?.(clientX, clientY);
  if (!range) return;
  const object = $getNearestNodeFromDOMNode(range.startContainer);
  if ($isDecoratorNode(object)) object.selectNext(0, 0);
  else selection.applyDOMRange(range);
}

/** Puts it in at the caret. `false` for a picture that may not come along, and nothing beside it. */
export function $paste(html: string, text: string, options: ReadOptions): boolean {
  // Firefox has none beside a divider that is alone.
  if (!$getSelection()) $getRoot().selectEnd();
  $beginInside();
  const selection = $getSelection();
  if ($isRangeSelection(selection)) {
    if ($findMatchingParent(selection.anchor.getNode(), $isCodeNode)) {
      selection.insertRawText(text || plainText(html, "html"));
      return true;
    }
    const address = options.allowed.has("link") ? pastedAddress(text) : null;
    if (address && !selection.isCollapsed()) {
      $setLink(address);
      return true;
    }
    // A link that was copied or dragged has words of its own.
    if (address && !/<a\s/i.test(html)) {
      $insertNodes([$createLinkNode(address, { rel: null }).append($createTextNode(text.trim()))]);
      return true;
    }
  }
  const nodes = html ? $readHtml(html, options) : [];
  const [only] = nodes;
  if (nodes.length === 1 && $isElementNode(only) && $isParagraphNode(only) && isInlineHtml(html)) {
    $insertNodes(only.getChildren());
  } else if (nodes.length > 0) $insertNodes(nodes);
  else if (text) $pasteText(text);
  else return !/<img[\s/]/i.test(html);
  return true;
}

/** An empty line stands between two paragraphs. */
function $pasteText(text: string): void {
  const lines = text.replace(/\r\n?/g, "\n").replace(/(?<!\n)\n+$/, "");
  const selection = $getSelection();
  if ($isRangeSelection(selection) && !lines.includes("\n\n")) {
    selection.insertRawText(lines);
    return;
  }
  $insertNodes(
    lines.split(/\n{2,}/).map((part) => {
      const block = $createParagraphNode();
      for (const [i, line] of part.split("\n").entries()) {
        if (i > 0) block.append($createLineBreakNode());
        if (line) block.append($createTextNode(line));
      }
      return block;
    }),
  );
}

/**
 * Whether the files of a paste only picture its text, as with cells of a spreadsheet. A file that is
 * copied in a file manager brings its name as text, and then the file is meant.
 */
export function isPictureOfText(files: readonly File[], data: DataTransfer): boolean {
  const text = data.getData("text/plain").trim();
  if (!text) return false;
  return !text.split(/[\r\n]+/).every((line) => files.some(({ name }) => line.endsWith(name)));
}
