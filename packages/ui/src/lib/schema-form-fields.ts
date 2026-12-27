/**
 * What a Schema Form is made of, and which of its fields are asked for. It needs no browser, so a
 * server can tell with the same list what it has to insist on.
 * Kept free of "use client" so any module can import it.
 */

import {
  type QueryCondition,
  type QueryField,
  type QueryNode,
  testQuery,
} from "./query-conditions.js";

export interface FormFieldOption {
  value: string;
  /** Default: the value. */
  label?: string | undefined;
  /** Stands below the label of a radio button or a checkbox. A select leaves it out. */
  description?: string | undefined;
  disabled?: boolean | undefined;
}

/** One field of a form as plain JSON, so that it can come from a server or a form builder. */
export interface FormFieldSpec {
  /** The key of its value, and its name in the form's data. Each name stands in one field only. */
  name: string;
  label: string;
  /**
   * `"text"`, `"email"`, `"tel"`, `"url"`, `"textarea"`, `"number"`, `"select"`, `"radio"`,
   * `"choice"` (radio buttons for up to four options, a select for more), `"checkbox"`, `"switch"`,
   * `"checkboxes"`, or a key of `controls`. Default `"text"`, also for a word that nobody knows.
   */
  kind?: string | undefined;
  /** A hint below the control. */
  description?: string | undefined;
  /** An example inside a text field, or what a select says before an answer. */
  placeholder?: string | undefined;
  required?: boolean | undefined;
  /** For the kinds that offer something to choose. A text is its own label. */
  options?: readonly (string | FormFieldOption)[] | undefined;
  /** The least number, or the fewest checkboxes to tick. */
  min?: number | undefined;
  /** The greatest number, or the most checkboxes to tick. */
  max?: number | undefined;
  /** The step of a number. */
  step?: number | undefined;
  /** The most characters of a text. */
  maxLength?: number | undefined;
  /** A regular expression that the whole text has to match, as an input's `pattern`. */
  pattern?: string | undefined;
  /** What to say when it doesn't match. Default: the browser's message, which doesn't say why. */
  patternMessage?: string | undefined;
  /** What the browser may fill in, such as `"given-name"`. */
  autoComplete?: string | undefined;
  /** How many columns it takes. Default `1`, and the whole row for a textarea. */
  span?: number | "full" | undefined;
  /** Asks for it only when the other answers meet these conditions. Their `field` is a name. */
  showIf?: QueryNode | undefined;
  /** What it begins with, unless the form's own values say something else. */
  defaultValue?: unknown | undefined;
  disabled?: boolean | undefined;
  /** More props for a control of your own, such as `{ "defaultCountry": "GB" }`. */
  props?: Readonly<Record<string, unknown>> | undefined;
}

/** Fields under a title. */
export interface FormSectionSpec {
  title: string;
  description?: string | undefined;
  fields: readonly FormFieldSpec[];
}

/** A form as a list: fields, sections of fields, or both. */
export type FormSpec = readonly (FormFieldSpec | FormSectionSpec)[];

/** The answers, by the names of the fields. */
export type SchemaFormValues = Record<string, unknown>;

/** The kinds that need no control of one's own. */
export const builtInKinds: readonly string[] = [
  ...["text", "email", "tel", "url", "textarea", "number", "select", "radio", "choice"],
  ...["checkbox", "switch", "checkboxes"],
];

export const isSection = (entry: FormFieldSpec | FormSectionSpec): entry is FormSectionSpec =>
  "fields" in entry;

export const fieldsIn = (spec: FormSpec): FormFieldSpec[] =>
  spec.flatMap((entry) => (isSection(entry) ? entry.fields : [entry]));

/** An untouched checkbox says no, and that is an answer. */
function emptyValue(kind: string | undefined): unknown {
  if (kind === "checkbox" || kind === "switch") return false;
  if (kind === "checkboxes") return [];
  // `null` for a control of your own too: `undefined` would tell it to keep the value itself.
  return !kind || /^(text|email|tel|url|textarea)$/.test(kind) ? "" : null;
}

/**
 * Every field with its value, and whatever else `values` holds. An `undefined` in there, as from
 * `{ phone: customer.phone }`, is no value: it would tell a control to keep its own.
 */
export function completeValues(spec: FormSpec, values: SchemaFormValues): SchemaFormValues {
  const own = fieldsIn(spec).map(({ name, kind, defaultValue }) => [
    name,
    defaultValue ?? emptyValue(kind),
  ]);
  const given = Object.entries(values).filter(([, value]) => value !== undefined);
  return Object.fromEntries([...own, ...given]);
}

/**
 * What somebody typed or chose in a control before React was there. It stands in the page, and React
 * doesn't know of it. `undefined` is for a control that still says what it was drawn with.
 */
export function earlyAnswer(
  kind: string,
  text: string,
  control: Pick<HTMLInputElement, "value" | "defaultValue"> | null | undefined,
): unknown {
  if (!control) return undefined;
  const { value, defaultValue } = control;
  if (kind === "number") {
    // Written in the way of its country: only a whole number is the same everywhere.
    const isRead = value !== defaultValue && /^(-?\d+)?$/.test(value);
    return isRead ? (value ? Number(value) : null) : undefined;
  }
  // A textarea has line ends of its own.
  if (value === text.replace(/\r\n?/g, "\n")) return undefined;
  return kind === "select" ? value || null : value;
}

/** The check of what no attribute of the browser says, or says in words that help nobody. */
export function checkOf(
  { kind, required, min, max, pattern, patternMessage }: FormFieldSpec,
  labels: { atLeast: (count: number) => string; atMost: (count: number) => string },
): ((value: unknown) => string | null) | undefined {
  if (kind === "checkboxes") {
    const least = Math.max(min ?? 0, required ? 1 : 0);
    return (value: unknown) => {
      const count = Array.isArray(value) ? value.length : 0;
      // Nothing at all is an answer when none is asked for.
      if (count < least && (count > 0 || required)) return labels.atLeast(least);
      return max !== undefined && count > max ? labels.atMost(max) : null;
    };
  }
  if (!pattern || !patternMessage) return undefined;
  return (value: unknown) => {
    try {
      const whole = new RegExp(`^(?:${pattern})$`, "u");
      return !value || whole.test(String(value)) ? null : patternMessage;
    } catch {
      // As a browser does with a pattern it can't read.
      return null;
    }
  };
}

const conditionsIn = ({ rules }: QueryNode): QueryCondition[] =>
  rules.flatMap((rule) => ("rules" in rule ? conditionsIn(rule) : [rule]));

/** What a condition is compared with. A date is text, which stands in the right order as it is. */
const kindOf = (field: FormFieldSpec | undefined, value: unknown): QueryField["kind"] =>
  field?.options
    ? "choice"
    : typeof value === "number" || typeof value === "boolean"
      ? (typeof value as "number" | "boolean")
      : "text";

/**
 * Goes through all conditions. A question that isn't asked has no answer for the next one. Reports
 * what can't be right: a circle, and a condition on a name that nobody knows.
 */
export function judgeFields(
  spec: FormSpec,
  values: SchemaFormValues,
  report: (problem: string) => void = () => {},
): Set<string> {
  const byName = new Map(fieldsIn(spec).map((field) => [field.name, field]));
  const answers = new Map<string, boolean>();
  const asking: string[] = [];

  const isShown = (field: FormFieldSpec): boolean => {
    const { name, showIf } = field;
    const known = answers.get(name);
    if (known !== undefined) return known;
    if (!showIf) return true;
    if (asking.includes(name)) {
      const circle = [...asking.slice(asking.indexOf(name)), name].join(" → ");
      report(`the conditions go round in a circle: ${circle}. "${name}" counts as shown.`);
      return true;
    }
    asking.push(name);
    const conditions = conditionsIn(showIf);
    const operators = conditions.map(({ operator }) => operator);
    const record: SchemaFormValues = {};
    const queried: QueryField[] = [];
    for (const { field: id } of conditions) {
      const other = byName.get(id);
      if (!other && !Object.hasOwn(values, id)) {
        // Left out of the fields, the condition is no hindrance: better a question too many.
        report(`"${name}" asks for "${id}", which is no field and has no value.`);
        continue;
      }
      const value = !other || isShown(other) ? values[id] : undefined;
      // A file or a signature is there or it isn't.
      const isThing = typeof value === "object" && value !== null && !Array.isArray(value);
      Object.defineProperty(record, id, { value: isThing ? "there" : value });
      queried.push({ id, label: id, kind: kindOf(other, value), operators });
    }
    asking.pop();
    const shown = testQuery(showIf, record, queried);
    answers.set(name, shown);
    return shown;
  };

  return new Set([...byName.values()].filter(isShown).map(({ name }) => name));
}

/**
 * The fields that are asked for with these answers, without the ones whose `showIf` hides them. A
 * server insists on a `required` field only if it is among them.
 */
export function shownFormFields(spec: FormSpec, values: SchemaFormValues): FormFieldSpec[] {
  const shown = judgeFields(spec, completeValues(spec, values));
  return fieldsIn(spec).filter(({ name }) => shown.has(name));
}

/** Fields in the order they stand, those next to each other with the same conditions together. */
export function groupFields(
  fields: readonly FormFieldSpec[],
): { showIf: QueryNode | undefined; fields: FormFieldSpec[] }[] {
  const groups: ReturnType<typeof groupFields> = [];
  for (const field of fields) {
    const last = groups.at(-1);
    if (last && JSON.stringify(last.showIf) === JSON.stringify(field.showIf)) {
      last.fields.push(field);
    } else {
      groups.push({ showIf: field.showIf, fields: [field] });
    }
  }
  return groups;
}

/** What somebody who writes such a list should hear of while developing. */
export function problemsIn(
  spec: FormSpec,
  values: SchemaFormValues,
  ownKinds: readonly string[],
): string[] {
  const problems = new Set<string>();
  const names = new Set<string>();
  for (const { name, kind = "text" } of fieldsIn(spec)) {
    if (names.has(name)) problems.add(`two fields have the name "${name}" and share one value.`);
    names.add(name);
    if (!builtInKinds.includes(kind) && !ownKinds.includes(kind)) {
      problems.add(
        `"${name}" is of the kind "${kind}", which is neither built in nor in \`controls\`. It shows as a text field.`,
      );
    }
  }
  judgeFields(spec, completeValues(spec, values), (problem) => problems.add(problem));
  return [...problems];
}
