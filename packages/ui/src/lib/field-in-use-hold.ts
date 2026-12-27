import type { SyntheticEvent } from "react";

/** What can be worked in a field. A radio of its own group is told by the group. */
const CONTROLS =
  "textarea,select,input:not([type=hidden],[aria-hidden=true],[role=radiogroup] *),[role=combobox],[role=checkbox],[role=switch],[role=radiogroup],[role=spinbutton],[contenteditable=true]";

/** What has a value that shows in the DOM, also when the control has no text. */
const VALUES = "input,select,textarea,[aria-checked],[aria-pressed],[aria-valuenow]";

const NOTE = "[data-slot=field-in-use-note]";

type TextControl = HTMLInputElement | HTMLTextAreaElement;

/** Whether the browser itself can keep it from being typed in. */
export const isText = (control: Element | null): control is TextControl =>
  control instanceof HTMLTextAreaElement ||
  (control instanceof HTMLInputElement &&
    !/checkbox|radio|file|range|color|button|submit|reset|image/.test(control.type));

export const controlIn = (root: HTMLElement | null) =>
  root?.querySelector<HTMLElement>(CONTROLS) ?? null;

/** The place of a group of radios is one of them. */
export function focusControl(root: HTMLElement | null): HTMLElement | null {
  const control = controlIn(root);
  return control?.matches("[role=radiogroup]")
    ? control.querySelector<HTMLElement>("[tabindex='0']")
    : control;
}

/** Writes in it as if somebody typed, so that the app hears of it. */
export function typeInto(control: TextControl, text: string) {
  const prototype = Object.getPrototypeOf(control);
  Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(control, text);
  control.focus();
  control.dispatchEvent(new Event("input", { bubbles: true }));
}

const CHANGING = /^(Arrow|Home|End|Page|Backspace|Delete|Enter)/;

/** A key that types, steps, picks or opens. The rest belongs to the browser and to the page. */
const isChanging = ({ key, altKey, ctrlKey, metaKey }: KeyboardEvent) => {
  const isCommand = ctrlKey || metaKey;
  if (key.length === 1 || key === "Enter") return !isCommand;
  return CHANGING.test(key) && (!altKey || /Up|Down/.test(key));
};

/**
 * Keeps a press, a key, a paste or a drop from a field that is somebody else's. In a text the caret
 * still goes where one wants, and its words can be copied. A control that is told by its own readOnly
 * hears everything.
 */
export function keepFrom(root: HTMLElement, event: SyntheticEvent, isTold: boolean) {
  const target = event.target as Element;
  const { type, nativeEvent } = event;
  if (target.closest(`${NOTE},a[href]`)) return;
  if (type.startsWith("key")) {
    const key = nativeEvent as KeyboardEvent;
    if (!isChanging(key)) return;
    // In a text that takes none, some browsers go back a page with Backspace and scroll with a space.
    if (isText(target) && /^(.|Backspace|Delete)$/.test(key.key)) event.preventDefault();
  }
  if (isTold) return;
  event.stopPropagation();
  // A popup of the field stands elsewhere in the page.
  const isInside = root.contains(target);
  const worked = target.closest("input,select,textarea,button,label,[role],[tabindex]");
  const isPut = /^(paste|cut|drop|dragover)$/.test(type);
  const isCalm = isInside && (isText(target) || !root.contains(worked) || worked === root);
  // The browser doesn't let these two be prevented here.
  if (isPut || !(isCalm || /^(wheel|touchstart)$/.test(type))) event.preventDefault();
  if (type === "click" && isInside && !isCalm) focusControl(root)?.focus();
}

export interface FieldHold {
  /** The id of the text that says whose it is, or null once it is free. */
  set: (describedBy: string | null, isTold: boolean) => void;
  /** Takes back what came past the lock. The text that came, or "" for a control without text. */
  undo: (control: Element) => string;
  end: () => void;
}

/**
 * Tells the controls in `root` that they are somebody else's, in the DOM, since the Field draws them
 * and may draw them again at any time. What the app has set there itself comes back at the end.
 * `onValue` hears of each value that has become another one.
 */
export function holdField(root: HTMLElement, onValue: () => void): FieldHold {
  /** What stood in an attribute that is ours for a while. */
  const before = new WeakMap<Node, Map<string, string | null>>();
  const values = new WeakMap<Element, readonly [string, boolean]>();
  let id: string | null = null;
  let isTold = false;
  let last: string | undefined;

  const put = (control: Element, name: string, value: string | null) => {
    if (control.getAttribute(name) === value) return;
    if (value === null) control.removeAttribute(name);
    else control.setAttribute(name, value);
  };

  const apply = (records: MutationRecord[]) => {
    // Not ours any more: the app has written there.
    for (const { target, attributeName } of records) {
      before.get(target)?.delete(attributeName as string);
    }
    for (const control of root.querySelectorAll<HTMLInputElement>(CONTROLS)) {
      const described = (control.getAttribute("aria-describedby") ?? "").split(" ");
      const ids = described.filter((one) => one && !one.endsWith("-in-use"));
      put(control, "aria-describedby", [...ids, id].filter(Boolean).join(" ") || null);
      values.set(control, [control.value, control.checked]);

      const ours = before.get(control) ?? new Map<string, string | null>();
      before.set(control, ours);
      const look = /^(file|radio|color)$/.test(control.type) ? "aria-disabled" : "aria-readonly";
      const names = isText(control) ? ["readonly", look] : isTold ? [] : [look];
      for (const name of id ? names : []) {
        const has = control.getAttribute(name);
        if (name === "readonly" ? has !== null : has === "true") continue;
        ours.set(name, has);
        put(control, name, "true");
      }
      if (id) continue;
      for (const [name, value] of ours) put(control, name, value);
      ours.clear();
    }
    observer.takeRecords();

    const now = [...root.querySelectorAll<HTMLInputElement>(VALUES)].map((one) => [
      one.value,
      ...["aria-checked", "aria-pressed", "aria-valuenow"].map((name) => one.getAttribute(name)),
    ]);
    const text = JSON.stringify(now);
    const isNew = last !== undefined && last !== text;
    last = text;
    if (isNew) onValue();
  };

  const observer = new MutationObserver(apply);
  observer.observe(root, {
    subtree: true,
    childList: true,
    attributeFilter: [
      ...["aria-describedby", "readonly", "aria-readonly", "aria-disabled"],
      ...["value", "aria-checked", "aria-pressed", "aria-valuenow"],
    ],
  });
  // Dictation and the undo of a menu have no key. React's own event of this name is another one.
  const onBeforeInput = (event: Event) => {
    if (id && !isTold && !isText(event.target as Element)) event.preventDefault();
  };
  root.addEventListener("beforeinput", onBeforeInput);

  return {
    set: (describedBy, told) => {
      id = describedBy;
      isTold = told;
      apply(observer.takeRecords());
    },
    undo: (control) => {
      const field = control as HTMLInputElement;
      const [value, checked] = values.get(control) ?? [];
      const text = isText(control) && control.value !== value ? control.value : "";
      if (value !== undefined && field.type !== "file") field.value = value;
      if (checked !== undefined) field.checked = checked;
      return text;
    },
    end: () => {
      id = null;
      last = undefined;
      apply(observer.takeRecords());
      observer.disconnect();
      root.removeEventListener("beforeinput", onBeforeInput);
    },
  };
}
