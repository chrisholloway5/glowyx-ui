/** What a form would send, by the names of its fields. A file is kept as its name, size and date. */
export type FormSnapshot = ReadonlyMap<string, readonly string[]>;

const textOf = (value: FormDataEntryValue) => {
  if (typeof value === "string") return value;
  // An input for files that nobody used sends an empty file with the time of now.
  return value.name || value.size ? `${value.name}/${value.size}/${value.lastModified}` : "";
};

/** What was sent, to be compared with what stands in the form now. */
export function snapshotOf(data: FormData): FormSnapshot {
  const values = new Map<string, string[]>();
  for (const [name, value] of data) {
    const list = values.get(name);
    if (list) list.push(textOf(value));
    else values.set(name, [textOf(value)]);
  }
  return values;
}

/** What `form` would send now. A field without a name, or out of use, isn't in it. */
export const takeFormSnapshot = (form: HTMLFormElement): FormSnapshot =>
  snapshotOf(new FormData(form));

/** The names whose values differ, in the order of the form. A box that lost its tick is one of them. */
export function changedNames(before: FormSnapshot, now: FormSnapshot): string[] {
  return [...new Set([...now.keys(), ...before.keys()])].filter((name) => {
    const old = before.get(name);
    const own = now.get(name);
    return old?.length !== own?.length || old?.some((value, index) => value !== own?.[index]);
  });
}

/**
 * The names whose values in `form` differ from those of `saved`. A field that is out of use sends
 * nothing, which nobody did to it: it counts as it did in `last`, what this said before. So a form that
 * is locked while it saves keeps its number.
 */
export function changedIn(
  form: HTMLFormElement,
  saved: FormSnapshot,
  last: readonly string[] = [],
  now: FormSnapshot = takeFormSnapshot(form),
): string[] {
  const resting = new Set(
    [...form.elements]
      .filter((element) => element.matches(":disabled"))
      .map((element) => (element as Control).name),
  );
  return changedNames(saved, now).filter(
    (name) => now.has(name) || !resting.has(name) || last.includes(name),
  );
}

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** Past React, which has a setter of its own on each element and would miss the change. */
function write(control: Control, value: string) {
  const { set } = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(control), "value") ?? {};
  if (set) set.call(control, value);
  else control.value = value;
}

const tell = (control: Control) => {
  for (const type of ["input", "change"]) {
    control.dispatchEvent(new Event(type, { bubbles: true }));
  }
};

/**
 * Writes the values of `snapshot` into the fields that differ, as if somebody had typed or ticked
 * them, so that controlled fields hear of it. It can't choose a file again, nor bring back a row that
 * is gone.
 */
export function restoreFormSnapshot(form: HTMLFormElement, snapshot: FormSnapshot): void {
  const changed = new Set(changedNames(snapshot, takeFormSnapshot(form)));
  /** How many fields of a name have had their value. */
  const places = new Map<string, number>();
  for (const control of [...form.elements] as Control[]) {
    if (!changed.has(control.name) || control.matches(":disabled")) continue;
    const values = snapshot.get(control.name) ?? [];
    if (control.type === "checkbox" || control.type === "radio") {
      const box = control as HTMLInputElement;
      const isWanted = values.includes(box.value);
      // A radio button can't be let go of, only another one chosen.
      if (box.checked !== isWanted && (isWanted || box.type === "checkbox")) box.click();
    } else if (control.type === "select-multiple") {
      for (const option of (control as HTMLSelectElement).options) {
        option.selected = values.includes(option.value);
      }
      tell(control);
    } else if (control.type === "file") {
      if (values.every((value) => value === "")) {
        control.value = "";
        tell(control);
      }
    } else if (!/^(button|submit|reset|image|fieldset|output)$/.test(control.type)) {
      const place = places.get(control.name) ?? 0;
      places.set(control.name, place + 1);
      const value = values[place] ?? "";
      if (control.value === value) continue;
      write(control, value);
      tell(control);
    }
  }
}

/** The fields that are marked as wrong, or that the browser won't send, in the order of the form. */
export function invalidFields(form: HTMLFormElement): HTMLElement[] {
  const found = new Set<HTMLElement>();
  const seen = new Set<Element>();
  const all = new Set([
    ...form.querySelectorAll<HTMLElement>("[aria-invalid=true]"),
    ...([...form.elements] as HTMLElement[]),
  ]);
  for (const element of all) {
    const isWrong =
      element.getAttribute("aria-invalid") === "true" ||
      (!form.noValidate && element.matches(":invalid:not(fieldset)"));
    if (!isWrong) continue;
    // A field may mark both its button and the input behind it, or each of its radio buttons.
    const field = element.closest("[data-slot=field]") ?? element;
    if (seen.has(field)) continue;
    seen.add(field);
    found.add(element);
  }
  return [...found].sort((a, b) =>
    a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
  );
}
