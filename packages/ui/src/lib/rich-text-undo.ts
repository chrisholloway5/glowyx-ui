/**
 * Undo in the rich text editor. It is Lexical's own, which passes over a change that touched a single text
 * and left it the same, also when something around it is another: Enter before a link, or a new address.
 */
import { createEmptyHistoryState, registerHistory } from "@lexical/history";
import {
  $getNodeByKey,
  $isElementNode,
  HISTORIC_TAG,
  HISTORY_MERGE_TAG,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  mergeRegister,
  type NodeKey,
} from "lexical";

/** What a node is, and which others are in it. */
function $written(key: NodeKey): string | null {
  const node = $getNodeByKey(key);
  return (
    node && JSON.stringify([node.exportJSON(), $isElementNode(node) && node.getChildrenKeys()])
  );
}

/** Changes within `delay` ms of each other are one step, when they are of the same kind. */
export function registerUndo(editor: LexicalEditor, delay = 300): () => void {
  return mergeRegister(
    // Before the history, which gets the same tags.
    editor.registerUpdateListener((update) => {
      const { dirtyElements, dirtyLeaves, prevEditorState, editorState, tags } = update;
      if (dirtyLeaves.size !== 1 || editor.isComposing()) return;
      if (tags.has(HISTORIC_TAG) || tags.has(HISTORY_MERGE_TAG)) return;
      const isSame = (key: NodeKey) => {
        const [before, now] = [prevEditorState, editorState].map((state) =>
          state.read(() => $written(key), { editor }),
        );
        return before === now;
      };
      if ([...dirtyLeaves].every(isSame) && ![...dirtyElements.keys()].every(isSame)) {
        tags.add(HISTORY_PUSH_TAG);
      }
    }),
    registerHistory(editor, createEmptyHistoryState(), delay),
  );
}
