"use client";

import { toast, toastUndo } from "glowyx-ui";
import { NotAllowed } from "./rights";
import { type Done, ServerError, undoChange } from "./server";
import type { Change } from "./types";
import { refresh } from "./use-answer";

/*
 * How everything is changed here: the server is asked first, and only what it has done is said, with a way
 * to take it back. What it refused stays as it was.
 */

interface Step {
  change: Change;
  /** Its message, while that stands there: takes the step back, or goes. */
  message: { undo: () => void; commit: () => void } | null;
  onUndone: (() => void) | undefined;
}

/** What was changed since the page was loaded, the last at the end. Z takes them back one after the other. */
const steps: Step[] = [];

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * Whether the server itself said no. When the connection broke off, it may have done what it was asked for,
 * and only its answer was lost.
 */
const isRefused = (error: unknown) => error instanceof ServerError || error instanceof NotAllowed;
const unsure = "The connection broke off before the server answered. Look at what stands here now.";

/** "58213 packed", "14 orders sent", "the settings changed". */
export const sentenceOf = ({ did, to }: Pick<Change, "did" | "to">) => {
  const label = to.label.charAt(0).toUpperCase() + to.label.slice(1);
  return did.endsWith(" of") ? `${label}: ${did.slice(0, -3)}` : `${label} ${did}`;
};

/** The server gets them one by one: an earlier change can be taken back only once the later one is. */
let before: Promise<unknown> = Promise.resolve();

async function takeBack(step: Step) {
  const at = steps.indexOf(step);
  // Gone at once, so that a second Z in a row takes the one before it.
  if (at >= 0) steps.splice(at, 1);
  try {
    const mine = before.then(() => undoChange(step.change.id));
    before = mine.catch(() => {});
    await mine;
  } catch (error) {
    if (at >= 0) steps.splice(at, 0, step);
    if (isRefused(error)) throw error;
    refresh();
    throw new Error(unsure);
  }
  refresh();
  step.onUndone?.();
}

export interface ActOptions {
  /** After it was taken back: to go to what it was done to, for example. */
  onUndone?: (() => void) | undefined;
  /** What is said of those that stayed as they were. */
  left?: ((count: number) => string) | undefined;
  /** Tries again after a refusal, with all that follows it. A form needs none: it keeps what was written. */
  again?: (() => void) | undefined;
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
    if (!isRefused(error)) {
      refresh();
      toast.error("Nobody knows whether that was saved", { description: unsure });
      return null;
    }
    toast.error("Nothing was changed", {
      description: messageOf(error),
      ...(options.again && { action: { label: "Try again", onClick: options.again } }),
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
  // One message is enough. What stood there can still be taken back: with Z, or on the page of changes.
  steps.at(-1)?.message?.commit();
  const mine: Step = { change, message: null, onUndone: options.onUndone };
  mine.message = toastUndo({
    title: sentenceOf(change),
    description,
    onUndo: () => takeBack(mine),
    onCommit: () => {
      mine.message = null;
    },
  });
  steps.push(mine);
  return done;
}

/** Takes the last change back, also when its message has gone. */
export async function undoLast() {
  const last = steps.at(-1);
  if (!last) {
    toast.info("Nothing to take back");
    return;
  }
  const { message } = last;
  if (message) {
    last.message = null;
    message.undo();
    return;
  }
  await undoOne(last.change);
}

/** Takes one change back, also one that was made before the page was loaded. */
export async function undoOne(change: Change) {
  const step = steps.find((each) => each.change.id === change.id);
  step?.message?.commit();
  try {
    await takeBack(step ?? { change, message: null, onUndone: undefined });
    toast.success(`Taken back: ${sentenceOf(change)}`);
  } catch (error) {
    toast.error("That couldn't be taken back", { description: messageOf(error) });
  }
}
