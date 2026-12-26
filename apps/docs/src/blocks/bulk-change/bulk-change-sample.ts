import type { BulkAnswer, BulkOptions, Done } from "./bulk-change";
import { applyTo, undoTo } from "./bulk-change-apply";
import { type Change, records, type Values } from "./bulk-change-data";

/*
 * Stands in for your server while the section has no `onChange` and no `onUndo`. Delete this file once
 * yours are there.
 */
const store = new Map<string, Values>(records.map(({ id, values }) => [id, values]));
const wait = (time: number) => new Promise((done) => setTimeout(done, time));

export async function sampleChange(
  ids: readonly string[],
  changes: readonly Change[],
  { signal, onProgress }: BulkOptions,
): Promise<BulkAnswer> {
  const done: string[] = [];
  const failed: BulkAnswer["failed"] = [];
  for (const id of ids) {
    if (signal.aborted) break;
    await wait(20);
    store.set(id, applyTo(store.get(id) ?? {}, changes));
    done.push(id);
    onProgress(done.length);
  }
  return { done, failed };
}

export async function sampleUndo(done: readonly Done[]): Promise<string[]> {
  await wait(400);
  return done.flatMap(({ id, before, after }) => {
    const back = undoTo(store.get(id) ?? after, before, after);
    if (back) store.set(id, back);
    return back ? [id] : [];
  });
}

export const sampleNote = "This is a sample: nothing was sent. Pass onChange and onUndo.";
