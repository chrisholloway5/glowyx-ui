/** What an assistant gives back: a text, or its pieces as they come. */
export type InlineAssistAnswer =
  string | AsyncIterable<string> | Promise<string | AsyncIterable<string>>;

export type AssistField = HTMLTextAreaElement | HTMLInputElement;

/** A text that is worked on, and where it stands in the whole. */
export interface AssistPassage {
  whole: string;
  text: string;
  start: number;
  end: number;
  /** Whether it is only what is marked. */
  isMarked: boolean;
}

/** The pieces of an answer, one after another. A whole text is one piece. */
export async function* piecesOf(answer: InlineAssistAnswer): AsyncGenerator<string> {
  const given = await answer;
  if (typeof given === "string") yield given;
  else yield* given;
}

/**
 * What is marked in a field, or all of it when nothing is. The space around it stays in the field: Windows
 * marks the one after a word with it, and a model gives none back.
 */
export function readPassage(field: AssistField): AssistPassage {
  const { value: whole, selectionStart, selectionEnd } = field;
  // An e-mail or a number field doesn't tell what is marked in it.
  const start = selectionStart ?? 0;
  const end = selectionEnd ?? 0;
  const isMarked = whole.slice(start, end).trim() !== "";
  const [from, to] = isMarked ? [start, end] : [0, whole.length];
  const part = whole.slice(from, to);
  const text = part.trim();
  if (!text) return { whole, text, start: from, end: to, isMarked };
  const first = from + part.indexOf(text);
  return { whole, text, start: first, end: first + text.length, isMarked };
}

/** A suggestion without the empty lines that models put round it. */
export const tidied = (text: string) => text.replace(/^\s*\n/, "").trimEnd();

/** Marks a part of a field. One that can't mark a part marks all or nothing. */
function mark(field: AssistField, from: number, to: number) {
  try {
    field.setSelectionRange(from, to);
  } catch {
    field.select();
  }
}

/**
 * Changes a part of a field as if it were typed, so that its own Undo takes it back. All of the text goes
 * in, also past the field's `maxlength`.
 */
export function typeInto(field: AssistField, from: number, to: number, given: string) {
  const text = field.tagName === "INPUT" ? given.replace(/\s*\n\s*/g, " ") : given;
  field.focus({ preventScroll: true });
  mark(field, from, to);
  // The browser would cut the text off there, and say nothing.
  const limit = field.getAttribute("maxlength");
  field.removeAttribute("maxlength");
  let done = false;
  try {
    // Out of date by name, and still the only way for a page to do that.
    done = field.ownerDocument.execCommand(text ? "insertText" : "delete", false, text);
  } catch {
    // It is gone from this browser, and the way below works without Undo.
  }
  if (!done) {
    const { value } = field;
    // React hears of a change only when the value was set past it.
    const { set } =
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field) as object, "value") ?? {};
    set?.call(field, value.slice(0, from) + text + value.slice(to));
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }
  if (limit !== null) field.setAttribute("maxlength", limit);
}

/** What goes between a text and one that is put below it. */
export const gapOf = (field: AssistField | null | undefined) =>
  field?.tagName === "INPUT" ? " " : "\n\n";
