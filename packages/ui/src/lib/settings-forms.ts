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
/** The id of the form that asks for all before somebody leaves. */
let asking: string | undefined;
const listeners = new Set<() => void>();

function publish(next: readonly SettingsFormState[]) {
  states = next;
  const first = next.find(({ guards, changes }) => guards && changes > 0);
  // It goes on asking when it is saved and another isn't, or its question would go, and the page with it.
  const isStill = first && next.some(({ id, guards }) => guards && id === asking);
  if (!isStill) asking = first?.id;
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

/** The one that asks for all: the first with changes, for as long as any has some. */
export const askingForm = (): string | undefined => asking;

/** What a form sends for one name: nothing, one text, or several. */
export type SentTexts = readonly string[];

export const hasSameTexts = (a: SentTexts = [], b: SentTexts = []): boolean =>
  a.length === b.length && a.every((text, index) => text === b[index]);

const fieldsOf = (form: HTMLFormElement, name: string) =>
  ([...form.elements] as HTMLInputElement[]).filter((field) => field.name === name);

/** What `form` would send if the fields called `name` held `value`. */
export function textsFor(form: HTMLFormElement, name: string, value: unknown): SentTexts {
  if (Array.isArray(value)) return value.map(String);
  const isBox = fieldsOf(form, name).some(({ type }) => /^(checkbox|radio)$/.test(type));
  if (value === false) return [];
  if (value === true) {
    const box = form.elements.namedItem(name);
    return [box instanceof HTMLInputElement ? box.value : "on"];
  }
  if (value === null || value === undefined) return isBox ? [] : [""];
  return [String(value)];
}

/**
 * What `form` would send if it held `values`. Those that it has no field for are left out: a page hands
 * the same object to all of its panels, and a server answers with more than it was sent. One that
 * `saved` holds and that sends nothing now, `[]`, is told also when its field has gone, as with a row.
 */
export const textsIn = (
  form: HTMLFormElement,
  values: object,
  saved?: FormSnapshot | null,
): Map<string, SentTexts> =>
  new Map(
    Object.entries(values)
      .map(([name, value]) => [name, textsFor(form, name, value)] as const)
      .filter(
        ([name, texts]) => fieldsOf(form, name).length > 0 || (!texts.length && saved?.has(name)),
      ),
  );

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
