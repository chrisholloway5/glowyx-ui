/**
 * Reads a prompt with gaps, such as "Write a {tone} reply to {name}", and fills it in.
 * Kept free of "use client" so a server can fill a prompt too.
 */

export interface PromptTemplateOption {
  /** What goes into the finished text. */
  value: string;
  /** What people choose, if that is another word. */
  label?: string | undefined;
}

/** What is known of a gap besides its name. */
export interface PromptTemplateField {
  /** What the gap is called. Default its name, with spaces for `_` and `-`. */
  label?: string | undefined;
  /** What to write in it, in a sentence. */
  description?: string | undefined;
  /** Makes it a choice. A plain text is its own label. */
  options?: readonly (string | PromptTemplateOption)[] | undefined;
  /** Shown while it is empty, as an example. Default its label. */
  placeholder?: string | undefined;
  /** What it begins with. */
  defaultValue?: string | undefined;
  /** Whether the prompt is of no use without it. Default `true`. */
  required?: boolean | undefined;
  /** Whether it takes several lines, as for a letter that somebody pastes. Default `false`. */
  multiline?: boolean | undefined;
}

export type PromptTemplateFields = Readonly<Record<string, PromptTemplateField>>;

export type PromptTemplatePart = { type: "text"; text: string } | { type: "gap"; name: string };

export interface FilledPrompt {
  /** The finished text. A gap without a value leaves nothing behind, and no double space either. */
  text: string;
  /** The names of the gaps that have no value and need one, in their order. */
  missing: string[];
}

/** Two braces for a plain one, or anything between two that holds no brace and no new line. */
const token = /\{\{|\}\}|\{([^{}\n]*)\}/g;
/** Begins with a letter, so that a piece of JSON or a set such as {1, 2} is left as it stands. */
const gapName = /^[\p{L}_][\p{L}\p{M}\p{N}_ .-]*$/u;

/**
 * Cuts a template into its plain texts and its gaps. A gap is a name in braces, `{topic}`; a plain
 * brace is written twice, `{{`. Braces round anything that isn't a name are plain text.
 */
export function parsePromptTemplate(template: string): PromptTemplatePart[] {
  const parts: PromptTemplatePart[] = [];
  const addText = (text: string) => {
    const last = parts.at(-1);
    if (last?.type === "text") last.text += text;
    else if (text) parts.push({ type: "text", text });
  };
  let from = 0;
  for (const match of template.matchAll(token)) {
    addText(template.slice(from, match.index));
    from = match.index + match[0].length;
    const name = match[1]?.trim();
    if (name !== undefined && gapName.test(name)) parts.push({ type: "gap", name });
    else addText(name === undefined ? match[0].charAt(0) : match[0]);
  }
  addText(template.slice(from));
  return parts;
}

/** What stands in a gap: the value, or what the field begins with. */
export function promptTemplateValue(
  name: string,
  values: Readonly<Record<string, string | undefined>>,
  fields: PromptTemplateFields = {},
): string {
  const value = Object.hasOwn(values, name) ? values[name] : undefined;
  return value ?? (Object.hasOwn(fields, name) ? fields[name]?.defaultValue : undefined) ?? "";
}

/**
 * Puts the values into the gaps, each once and as it is: a value with `{name}` in it isn't filled in
 * again. `fields` says which gaps may stay empty, and what a gap has without a value.
 */
export function fillPromptTemplate(
  template: string,
  values: Readonly<Record<string, string | undefined>>,
  fields: PromptTemplateFields = {},
): FilledPrompt {
  const missing = new Set<string>();
  let text = "";
  /** Whether the gap just before was left out: the spaces on its two sides then meet. */
  let left = false;
  const closeUp = (after: string) => {
    if (/(^|\s)$/.test(text) && /^[^\S\n]/.test(after)) return after.slice(1);
    if (/^([.,;:!?)\n]|$)/.test(after)) text = text.replace(/[^\S\n]$/, "");
    return after;
  };
  for (const part of parsePromptTemplate(template)) {
    if (part.type === "text") {
      // Not in one line: closeUp changes the text as well.
      const added = left ? closeUp(part.text) : part.text;
      text += added;
      left = false;
      continue;
    }
    const value = promptTemplateValue(part.name, values, fields);
    if (value.trim() !== "") {
      text += value;
      left = false;
      continue;
    }
    left = true;
    const field = Object.hasOwn(fields, part.name) ? fields[part.name] : undefined;
    if (field?.required !== false) missing.add(part.name);
  }
  if (left) closeUp("");
  return { text, missing: [...missing] };
}
