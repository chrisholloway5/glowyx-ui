/**
 * What Support Table works out of its data: the state of a cell, whether a row says the same of every
 * column, how much of the audience a row reaches, and which notes there are. Kept free of "use client".
 */
import type { ReactNode } from "react";

/** `"unknown"` is what nobody has looked at. It isn't `"no"`. */
export type SupportState = "yes" | "partly" | "no" | "unknown";

export interface SupportCell {
  state: SupportState;
  /** Since when, such as "17.2" or "2024". */
  since?: string | undefined;
  /** What has to be known about it. The same text in several cells is one note. "partly" needs one. */
  note?: ReactNode | undefined;
}

export interface SupportTableColumn {
  id: string;
  /** Its name, such as "Safari" or "17.2". */
  label: string;
  /** Stands over the name, such as a logo. The name is always there too. */
  icon?: ReactNode | undefined;
  /** What it belongs to. Neighbours with the same group stand under one head. */
  group?: string | undefined;
  /** Moves it to the front, where it stays in sight while the others scroll. */
  pinned?: boolean | undefined;
}

export interface SupportTableRow {
  id: string;
  /** The feature. */
  label: ReactNode;
  /** Its own page. The label is a link then. */
  href?: string | undefined;
  /** A line below the label. */
  description?: ReactNode | undefined;
  /** What it belongs to. Neighbours with the same group stand under one head. */
  group?: string | undefined;
  /** By the id of the column: a state, or one with more to say. What is left out isn't known. */
  cells: Readonly<Record<string, SupportState | SupportCell | undefined>>;
}

const states: readonly unknown[] = ["yes", "partly", "no", "unknown"] satisfies SupportState[];
const nothing: SupportCell = { state: "unknown" };

/** What stands in a cell. A state that doesn't exist, as in data from elsewhere, isn't known. */
export function supportCell({ cells }: SupportTableRow, column: string): SupportCell {
  const cell = Object.hasOwn(cells, column) ? cells[column] : undefined;
  const full = typeof cell === "string" ? { state: cell } : (cell ?? nothing);
  return states.includes(full.state) ? full : { ...full, state: "unknown" };
}

/** Whether a note says anything. */
export const isNote = (note: ReactNode) =>
  typeof note === "string" ? note.trim() !== "" : note != null && typeof note !== "boolean";

/** Whether all columns are in the same state. What isn't known differs from "no". */
export function isSameSupport(row: SupportTableRow, columns: readonly string[]): boolean {
  const [first, ...others] = columns.map((id) => supportCell(row, id).state);
  return others.every((state) => state === first);
}

/** How much of the audience has it, in percent: all of it, and only a part of it. */
export function supportShare(
  row: SupportTableRow,
  share: Readonly<Record<string, number>>,
): { yes: number; partly: number } {
  const sum = { yes: 0, partly: 0 };
  for (const [column, part] of Object.entries(share)) {
    const { state } = supportCell(row, column);
    if ((state === "yes" || state === "partly") && Number.isFinite(part)) sum[state] += part;
  }
  return sum;
}

/** The columns as they are drawn: those that are pinned come first. */
export function supportColumns(
  columns: readonly SupportTableColumn[],
): readonly SupportTableColumn[] {
  return [...columns.filter(({ pinned }) => pinned), ...columns.filter(({ pinned }) => !pinned)];
}

export interface Run<Item> {
  group: string | undefined;
  items: Item[];
}

/** Neighbours of the same group together. */
export function runsOf<Item extends { group?: string | undefined }>(
  items: readonly Item[],
): Run<Item>[] {
  const runs: Run<Item>[] = [];
  for (const item of items) {
    const run = runs.at(-1);
    if (run && run.group === item.group) run.items.push(item);
    else runs.push({ group: item.group, items: [item] });
  }
  return runs;
}
