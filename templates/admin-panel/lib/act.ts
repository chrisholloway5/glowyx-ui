"use client";

import { toast, toastUndo } from "glowyx-ui";
import { type Done, undoChange } from "./server";
import type { Change } from "./types";
import { refresh } from "./use-answer";

/*
 * How everything is changed here: the server is asked first, and only what it has done is said, with a way
 * to take it back. What it refused stays as it was.
 */

interface Last {
  change: Change;
  /** Takes it back as its message does, while that stands there. */
  inMessage: (() => void) | null;
  onUndone: (() => void) | undefined;
}

let last: Last | null = null;

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** "58213 packed", "14 orders sent", "the settings changed". */
export const sentenceOf = ({ did, to }: Pick<Change, "did" | "to">) => {
  const label = to.label.charAt(0).toUpperCase() + to.label.slice(1);
  return did.endsWith(" of") ? `${label}: ${did.slice(0, -3)}` : `${label} ${did}`;
};

async function takeBack({ change, onUndone }: Last) {
  await undoChange(change.id);
  if (last?.change.id === change.id) last = null;
  refresh();
  onUndone?.();
}

export interface ActOptions {
  /** After it was taken back: to go to what it was done to, for example. */
  onUndone?: (() => void) | undefined;
  /** What is said of those that stayed as they were. */
  left?: ((count: number) => string) | undefined;
}

/** Asks the server for a change, says what came of it, and gives it back. `null` when it was refused. */
export async function act(
  work: () => Promise<Done>,
  options: ActOptions = {},
): Promise<Done | null> {
  let done: Done;
  try {
    done = await work();
  } catch (error) {
    toast.error("That didn't work", {
      description: messageOf(error),
      action: { label: "Try again", onClick: () => void act(work, options) },
    });
    return null;
  }
  const { change, left } = done;
  const description =
    left > 0 ? (options.left?.(left) ?? `${left} stayed as they were`) : undefined;
  if (!change) {
    toast.info("Nothing was changed", { description });
    return done;
  }
  refresh();
  const mine: Last = { change, inMessage: null, onUndone: options.onUndone };
  const { undo } = toastUndo({
    title: sentenceOf(change),
    description,
    onUndo: () => takeBack(mine),
    onCommit: () => {
      mine.inMessage = null;
    },
  });
  mine.inMessage = undo;
  last = mine;
  return done;
}

/** Takes the last change back, also when its message has gone. */
export async function undoLast() {
  if (!last) {
    toast.info("Nothing to take back");
    return;
  }
  const { inMessage } = last;
  if (inMessage) {
    last.inMessage = null;
    inMessage();
    return;
  }
  await undoOne(last.change, last.onUndone);
}

/** Takes one change of the list back. */
export async function undoOne(change: Change, onUndone?: () => void) {
  try {
    await takeBack({ change, inMessage: null, onUndone });
    toast.success(`Taken back: ${sentenceOf(change)}`);
  } catch (error) {
    toast.error("That couldn't be taken back", { description: messageOf(error) });
  }
}
