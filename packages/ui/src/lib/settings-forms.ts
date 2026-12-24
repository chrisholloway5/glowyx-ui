import type { FormSnapshot } from "./form-changes.js";

/**
 * What the panels of a settings page know about each other: which of them have changes, so that leaving
 * the page asks once, and one Save Bar can stand for several. It is kept for the page and not in a
 * context, so that nobody has to put anything around their panels. Written in effects alone: on a
 * server nobody is in it. No "use client".
 */
export interface SettingsFormState {
  /** The id of the form element. */
  id: string;
  /** Whether a Save Bar saves it, and not a button of its own. */
  inBar: boolean;
  /** Whether it wants to be asked about before somebody leaves. */
  guards: boolean;
  /** How many fields differ from what is saved. */
  changes: number;
  saving: boolean;
  /** Why the last try failed. */
  error: string | null;
  /** Puts every field back to what is saved. */
  discard: () => void;
}

const none: readonly SettingsFormState[] = [];
let states = none;
const listeners = new Set<() => void>();

function publish(next: readonly SettingsFormState[]) {
  states = next;
  for (const listener of listeners) listener();
}

/** Adds a form at the end, or renews it in its place. */
export function tellSettingsForm(state: SettingsFormState): void {
  const isKnown = states.some(({ id }) => id === state.id);
  publish(
    isKnown ? states.map((each) => (each.id === state.id ? state : each)) : [...states, state],
  );
}

export function forgetSettingsForm(id: string): void {
  publish(states.filter((each) => each.id !== id));
}

/** The three functions that useSyncExternalStore takes. */
export const settingsForms = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  get: (): readonly SettingsFormState[] => states,
  getOnServer: (): readonly SettingsFormState[] => none,
};

/** The one that asks for all: the first with changes. */
export const askingForm = (): string | undefined =>
  states.find(({ guards, changes }) => guards && changes > 0)?.id;

/** What a form sends for one name: nothing, one text, or several. */
export type SentTexts = readonly string[];

export const hasSameTexts = (a: SentTexts = [], b: SentTexts = []): boolean =>
  a.length === b.length && a.every((text, index) => text === b[index]);

/** What `form` would send if the fields called `name` held `value`. */
export function textsFor(form: HTMLFormElement, name: string, value: unknown): SentTexts {
  if (Array.isArray(value)) return value.map(String);
  const isBox = [...form.elements].some(
    (field) =>
      (field as HTMLInputElement).name === name &&
      /^(checkbox|radio)$/.test((field as HTMLInputElement).type),
  );
  if (value === false) return [];
  if (value === true) {
    const box = form.elements.namedItem(name);
    return [box instanceof HTMLInputElement ? box.value : "on"];
  }
  if (value === null || value === undefined) return isBox ? [] : [""];
  return [String(value)];
}

/** `snapshot` with other texts for some names. A name that sends nothing isn't in a snapshot. */
export function withTexts(
  snapshot: FormSnapshot,
  news: ReadonlyMap<string, SentTexts>,
): Map<string, SentTexts> {
  const next = new Map(snapshot);
  for (const [name, texts] of news) {
    if (texts.length > 0) next.set(name, texts);
    else next.delete(name);
  }
  return next;
}
