import type { ComponentType, ReactNode } from "react";

/**
 * One filter or rule: "Total is more than 100". Plain JSON, so it goes into an address, a database or
 * a saved view, and a server can test it with the same functions.
 *
 * It comes from people. On a server, look its field up in a list of your own and pass its value as a
 * parameter: never build SQL by joining these texts.
 */
export interface QueryCondition {
  id: string;
  /** The `id` of a field. */
  field: string;
  /** The `value` of one of the field's operators. */
  operator: string;
  /**
   * What the operator needs: a text, a number, `true` or `false`, a day as "2026-12-24", or an
   * option's value. A list means any of them, and `between` takes two. Nothing yet: not finished.
   */
  value?: unknown | undefined;
}

/** Conditions, and groups of them, of which all or any have to be met. Plain JSON too. */
export interface QueryNode {
  id: string;
  combinator: "and" | "or";
  /** Turns the whole group around. */
  not?: boolean | undefined;
  rules: readonly (QueryCondition | QueryNode)[];
}

/** One condition, a group, or a list of conditions that all have to be met. */
export type QueryInput = QueryCondition | QueryNode | readonly QueryCondition[];

export interface QueryOption {
  value: string;
  label: string;
  icon?: ReactNode | undefined;
}

export interface QueryOperator {
  value: string;
  /** Stands in a menu, and in a sentence between the field's label and the value. */
  label: string;
  /** `false` for one that says it all, such as "is empty". */
  needsValue: boolean;
}

/** What a field's own editor gets. */
export interface QueryEditorProps {
  field: QueryField;
  value: unknown;
  onValueChange: (value: unknown) => void;
  close: () => void;
}

/** Something people can filter by. `Row` is what the records are. */
export interface QueryField<Row = unknown> {
  id: string;
  label: string;
  kind: "text" | "number" | "date" | "choice" | "boolean";
  /** The choices of a `choice`. */
  options?: readonly QueryOption[] | undefined;
  /**
   * Set when a record has several of the options at once, as with tags: the operators are then
   * "include" and its like. How many options a condition may name has nothing to do with it.
   */
  multiple?: boolean | undefined;
  /** Which operators it has, and in which order. Default: all of its kind. */
  operators?: readonly (string | QueryOperator)[] | undefined;
  /** Reads the field from a record. Default: the record's property with the field's `id`. */
  value?(record: Row): unknown;
  /** A test of its own, for operators of your own. `undefined` leaves the answer to ours. */
  test?(value: unknown, condition: QueryCondition, record: Row): boolean | undefined;
  /** What follows the label in a sentence: "is in the last 7 days". `undefined` leaves it to us. */
  describe?(condition: QueryCondition, options: QueryTextOptions): string | undefined;
  /** What people set the value with, in place of the usual control. */
  editor?: ComponentType<QueryEditorProps> | undefined;
}

export interface QueryTestOptions {
  /**
   * Whose day a `Date` in a record counts on, such as `"Europe/Rome"`. Default: where the code runs,
   * which on a server is seldom the reader's. A text such as "2026-12-24" is the same day everywhere.
   */
  timeZone?: string | undefined;
}

/** Everything that is said, in English unless you give it. */
export interface QueryWords {
  /** The labels of the operators, by their `value`. */
  operators?: Readonly<Record<string, string>> | undefined;
  yes?: string | undefined;
  no?: string | undefined;
  /** Stands for a value that is still missing. Default `"(not set)"`. */
  missing?: string | undefined;
  /** Turns a sentence around. Default: "not (…)". */
  not?: ((text: string) => string) | undefined;
  /** Puts a condition together, for a language with another order. `value` may be empty. */
  sentence?: ((parts: { field: string; operator: string; value: string }) => string) | undefined;
}

export interface QueryTextOptions {
  /** For numbers, days, and the "and" and "or" of a list. Default `"en-US"`. */
  locale?: Intl.LocalesArgument | undefined;
  words?: QueryWords | undefined;
}

const labels = {
  is: "is",
  "is-not": "is not",
  contains: "contains",
  "not-contains": "doesn't contain",
  starts: "starts with",
  ends: "ends with",
  more: "is more than",
  "at-least": "is at least",
  less: "is less than",
  "at-most": "is at most",
  before: "is before",
  until: "is on or before",
  after: "is after",
  from: "is on or after",
  between: "is between",
  include: "include",
  exclude: "don't include",
  "include-all": "include all of",
  empty: "is empty",
  "not-empty": "is not empty",
};
type Known = keyof typeof labels;

const isKnown = (operator: string): operator is Known => Object.hasOwn(labels, operator);
const isEmptiness = (operator: string) => operator === "empty" || operator === "not-empty";

const ofKind: Record<QueryField["kind"], readonly Known[]> = {
  text: ["contains", "not-contains", "is", "is-not", "starts", "ends", "empty", "not-empty"],
  number: ["is", "is-not", "more", "at-least", "less", "at-most", "between", "empty", "not-empty"],
  date: ["is", "is-not", "before", "until", "after", "from", "between", "empty", "not-empty"],
  choice: ["is", "is-not", "empty", "not-empty"],
  boolean: ["is"],
};
const ofSeveral: readonly Known[] = ["include", "exclude", "include-all", "empty", "not-empty"];

/** The caller's word for an operator. Its name may come from an address, and be "constructor". */
const ownWord = ({ operators = {} }: QueryWords, operator: string): string | undefined =>
  Object.hasOwn(operators, operator) ? operators[operator] : undefined;

const offeredBy = ({
  kind,
  multiple,
  operators,
}: QueryField): readonly (string | QueryOperator)[] =>
  operators ?? (kind === "choice" && multiple ? ofSeveral : ofKind[kind]);

/** The operators a field offers, the usual one first. */
export function operatorsFor(field: QueryField, words: QueryWords = {}): QueryOperator[] {
  return offeredBy(field).map((operator) => {
    const { value, label, needsValue } =
      typeof operator !== "string"
        ? operator
        : {
            value: operator,
            label: isKnown(operator) ? labels[operator] : operator,
            needsValue: !isEmptiness(operator),
          };
    return { value, label: ownWord(words, value) ?? label, needsValue };
  });
}

// ---- Values.

/** Without case, accents and spaces around it. */
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const twoDigits = (number: number) => String(number).padStart(2, "0");
const textOfDay = (year: number, month: number, day: number) =>
  `${String(year).padStart(4, "0")}-${twoDigits(month)}-${twoDigits(day)}`;

const formats = new Map<string, Intl.DateTimeFormat>();

/** The day of a moment in a zone, as "2026-12-24". Without a zone the day it is where the code runs. */
export function dayInZone(date: Date, timeZone: string | undefined): string {
  if (timeZone === undefined) {
    return textOfDay(date.getFullYear(), date.getMonth() + 1, date.getDate());
  }
  let format = formats.get(timeZone);
  if (!format) {
    // Kept, as making one takes longer than all that is done with it for a row.
    format = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
    formats.set(timeZone, format);
  }
  const [month = 0, day = 0, year = 0] = format.format(date).split("/").map(Number);
  return textOfDay(year, month, day);
}

/** The day of a date, as "2026-12-24". */
function dayOf(value: unknown, timeZone: string | undefined): string | undefined {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? undefined : dayInZone(value, timeZone);
  }
  const [day] = (typeof value === "string" && /^\d{4}-\d\d-\d\d(?!\d)/.exec(value)) || [];
  if (!day) return undefined;
  // Every month has these, and a table asks for many.
  if (/-(0[1-9]|1[0-2])-(0[1-9]|1\d|2[0-8])$/.test(day)) return day;
  // A day that no month has moves on to the next month, or is no date at all.
  const date = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day) ? day : undefined;
}

/** One value in the form in which it is compared, or `undefined` for none. */
function comparable(
  kind: QueryField["kind"],
  value: unknown,
  timeZone?: string | undefined,
): string | number | boolean | undefined {
  // A choice of days is told by their names, as `facetCounts` does.
  if (kind === "date" || (kind === "choice" && value instanceof Date)) {
    return dayOf(value, timeZone);
  }
  if (kind === "boolean") {
    return value === true || value === "true"
      ? true
      : value === false || value === "false"
        ? false
        : undefined;
  }
  if (typeof value === "object" || value === undefined) return undefined;
  const text = String(value).trim();
  if (text === "") return undefined;
  if (kind === "number") return Number.isNaN(Number(text)) ? undefined : Number(text);
  return kind === "text" ? fold(text) : text;
}

const listOf = (value: unknown): readonly unknown[] => (Array.isArray(value) ? value : [value]);
const isNothing = (value: unknown) => listOf(value).every((one) => one == null || one === "");

/** The field and the operator of a condition, and its values to compare with: only if it is whole. */
function whole<Row>(condition: QueryCondition, fields: readonly QueryField<Row>[]) {
  const field = fields.find(({ id }) => id === condition.field);
  const { operator } = condition;
  // Without operatorsFor, which makes a list: this runs for every record of a table.
  const offered =
    field &&
    offeredBy(field as QueryField).find(
      (one) => (typeof one === "string" ? one : one.value) === operator,
    );
  if (!offered) return undefined;
  const needsValue = typeof offered === "string" ? !isEmptiness(offered) : offered.needsValue;
  if (!needsValue) return { field, wanted: [] };
  if (isNothing(condition.value)) return undefined;
  // What an operator of the field's own takes is for its own test to know.
  if (!isKnown(operator)) return { field, wanted: [] };
  const wanted = listOf(condition.value).map((value) => comparable(field.kind, value));
  if (wanted.includes(undefined)) return undefined;
  if (operator === "between" && wanted.length !== 2) return undefined;
  return { field, wanted: wanted as (string | number | boolean)[] };
}

/**
 * Whether a condition can be tested: its field is there and has the operator, and the value is
 * there and makes sense, so no "Total is more than …" and no 31 February.
 */
export function isConditionComplete<Row>(
  condition: QueryCondition,
  fields: readonly QueryField<Row>[],
): boolean {
  return whole(condition, fields) !== undefined;
}

/** `undefined` for what isn't a whole condition: neither met nor not. */
function judge<Row>(
  condition: QueryCondition,
  record: Row,
  fields: readonly QueryField<Row>[],
  { timeZone }: QueryTestOptions = {},
): boolean | undefined {
  const ready = whole(condition, fields);
  if (!ready) return undefined;
  const { field, wanted } = ready;
  const { operator } = condition;
  const value = field.value
    ? field.value(record)
    : (record as Readonly<Record<string, unknown>> | null | undefined)?.[field.id];
  const own = field.test?.(value, condition, record);
  if (own !== undefined || !isKnown(operator)) return own;

  const has = listOf(value)
    // A record may hold a moment as its milliseconds.
    .map((one) => (field.kind === "date" && typeof one === "number" ? new Date(one) : one))
    .map((one) => comparable(field.kind, one, timeZone))
    .filter((one) => one !== undefined);
  /** Whether any value of the record stands so to any value of the condition. */
  const any = (
    stands: (one: string | number | boolean, other: string | number | boolean) => boolean,
  ) => has.some((one) => wanted.some((other) => stands(one, other)));

  switch (operator) {
    case "is":
    case "include":
      return any((one, other) => one === other);
    case "is-not":
    case "exclude":
      return !any((one, other) => one === other);
    case "include-all":
      return wanted.every((one) => has.includes(one));
    case "contains":
      return any((one, other) => String(one).includes(String(other)));
    case "not-contains":
      return !any((one, other) => String(one).includes(String(other)));
    case "starts":
      return any((one, other) => String(one).startsWith(String(other)));
    case "ends":
      return any((one, other) => String(one).endsWith(String(other)));
    case "more":
    case "after":
      return any((one, other) => one > other);
    case "at-least":
    case "from":
      return any((one, other) => one >= other);
    case "less":
    case "before":
      return any((one, other) => one < other);
    case "at-most":
    case "until":
      return any((one, other) => one <= other);
    case "between": {
      // Days are compared as they are written, and that works out as it does for numbers.
      const [one, other] = wanted as [number, number];
      const [low, high] = one <= other ? [one, other] : [other, one];
      return (has as number[]).some((value) => value >= low && value <= high);
    }
    case "empty":
      return has.length === 0;
    case "not-empty":
      return has.length > 0;
  }
}

/**
 * Whether a record meets a condition. Texts are compared without case and accents, and days as they
 * are written, without a time zone. Of a list in the record one entry is enough. What isn't a whole
 * condition, or is about a field that is gone, lets everything through: half a filter must not empty
 * a table.
 */
export function testCondition<Row>(
  condition: QueryCondition,
  record: Row,
  fields: readonly QueryField<Row>[],
  options?: QueryTestOptions,
): boolean {
  return judge(condition, record, fields, options) ?? true;
}

const isList = (query: QueryInput): query is readonly QueryCondition[] => Array.isArray(query);
const isGroup = (query: QueryCondition | QueryNode): query is QueryNode => "rules" in query;
const asOne = (query: QueryInput): QueryCondition | QueryNode =>
  isList(query) ? { id: "", combinator: "and", rules: query } : query;

/**
 * Whether a record meets conditions and groups of them. What isn't a whole condition is left out,
 * and so is a group with none in it. If nothing is left, every record will do.
 */
export function testQuery<Row>(
  query: QueryInput,
  record: Row,
  fields: readonly QueryField<Row>[],
  options?: QueryTestOptions,
): boolean {
  const answer = (part: QueryCondition | QueryNode): boolean | undefined => {
    if (!isGroup(part)) return judge(part, record, fields, options);
    const answers = part.rules.map(answer).filter((one) => one !== undefined);
    if (answers.length === 0) return undefined;
    const met = part.combinator === "or" ? answers.includes(true) : !answers.includes(false);
    return part.not ? !met : met;
  };
  return answer(asOne(query)) ?? true;
}

// ---- Sentences.

function valueToText(
  field: QueryField | undefined,
  value: unknown,
  { locale = "en-US", words = {} }: QueryTextOptions,
): string {
  if (isNothing(value)) return words.missing ?? "(not set)";
  const read = field && comparable(field.kind, value);
  if (field?.kind === "number" && typeof read === "number") {
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 20 }).format(read);
  }
  if (field?.kind === "date" && read) {
    const day = new Date(`${read}T00:00:00Z`);
    return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(day);
  }
  if (typeof read === "boolean") return read ? (words.yes ?? "yes") : (words.no ?? "no");
  return (
    field?.options?.find((option) => option.value === read)?.label ??
    (typeof value === "object" ? JSON.stringify(value) : String(value))
  );
}

/**
 * Says what a query asks for, "Status is Open or Waiting", for a chip, a summary and a screen
 * reader. It names unfinished conditions and unknown fields too, by what they hold.
 */
export function queryToText<Row>(
  query: QueryInput,
  fields: readonly QueryField<Row>[],
  options: QueryTextOptions = {},
): string {
  const { locale = "en-US", words = {} } = options;
  const list = (parts: readonly string[], type: "conjunction" | "disjunction") =>
    new Intl.ListFormat(locale, { type }).format(parts);

  const say = (condition: QueryCondition): string => {
    const field = fields.find(({ id }) => id === condition.field) as QueryField | undefined;
    const name = field?.label ?? condition.field;
    const own = field?.describe?.(condition, options);
    if (own !== undefined) return `${name} ${own}`;

    const { value: operator } = condition;
    const known =
      field && operatorsFor(field, words).find((one) => one.value === condition.operator);
    const label =
      known?.label ??
      ownWord(words, condition.operator) ??
      (isKnown(condition.operator) ? labels[condition.operator] : condition.operator);
    let value = "";
    if (known?.needsValue ?? !isEmptiness(condition.operator)) {
      const both = condition.operator === "between";
      const values = both ? [0, 1].map((i) => listOf(operator)[i]) : listOf(operator);
      const texts = (values.length > 0 ? values : [undefined]).map((one) =>
        valueToText(field, one, options),
      );
      const all = both || condition.operator === "include-all";
      value = list(texts, all ? "conjunction" : "disjunction");
    }
    if (words.sentence) return words.sentence({ field: name, operator: label, value });
    return [name, label, value].filter(Boolean).join(" ");
  };

  const write = (part: QueryCondition | QueryNode, inside: boolean): string => {
    if (!isGroup(part)) return say(part);
    const parts = part.rules.map((rule) => write(rule, part.rules.length > 1)).filter(Boolean);
    if (parts.length === 0) return "";
    const text = list(parts, part.combinator === "or" ? "disjunction" : "conjunction");
    if (part.not) return words.not ? words.not(text) : `not (${text})`;
    return inside && parts.length > 1 ? `(${text})` : text;
  };
  return write(asOne(query), false);
}

// ---- The text form: status:open total:>100 -owner:ada

/** In quotes whatever would be read as something else. */
const quoted = (text: string) => `"${text.replace(/["\\]/g, "\\$&")}"`;
const atom = (value: unknown) => {
  const text = String(value);
  return text === "" || /[\s"\\,*+()]|^[<>]|\.\./.test(text) ? quoted(text) : text;
};

const signs: { [Operator in Known]?: string } = {
  more: ">",
  after: ">",
  "at-least": ">=",
  from: ">=",
  less: "<",
  before: "<",
  "at-most": "<=",
  until: "<=",
};
const bySign: Record<string, { number: Known; date: Known }> = {
  ">": { number: "more", date: "after" },
  ">=": { number: "at-least", date: "from" },
  "<": { number: "less", date: "before" },
  "<=": { number: "at-most", date: "until" },
};

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/** What follows the colon. */
function writeValue(operator: string, value: unknown): string {
  const values = listOf(value);
  const [first, second] = values;
  const isPlain = values.every((one) => typeof one !== "object");
  if (isPlain && isKnown(operator)) {
    const sign = signs[operator];
    if (operator.startsWith("is") || operator === "include" || operator === "exclude") {
      return values.map(atom).join(",");
    }
    if (operator === "include-all") return values.map((one) => `+${atom(one)}`).join("");
    if (operator === "between" && values.length === 2) return `${atom(first)}..${atom(second)}`;
    if (values.length === 1) {
      if (sign) return sign + atom(first);
      if (operator.endsWith("contains")) return `*${atom(first)}*`;
      if (operator === "starts") return `${atom(first)}*`;
      if (operator === "ends") return `*${atom(first)}`;
    }
  }
  // An operator of your own, or a value that only it takes: its name in brackets, and the value.
  const text = typeof value === "string" && parseJson(value) === undefined ? value : undefined;
  return `(${atom(operator)})${isNothing(value) ? "" : atom(text ?? JSON.stringify(value))}`;
}

/**
 * Writes conditions as a text that people can read, type and share in an address:
 *
 * - `status:open,waiting` is any of them, `-status:open` is not
 * - `total:>100`, `total:<=100`, `due:2026-01-01..2026-01-31`
 * - `name:*ada*` contains, `name:ada*` starts with, `name:*ada` ends with
 * - `tags:+new+vip` include all of them
 * - `owner:""` is empty, `-owner:""` is not
 * - `due:(last)7` for an operator of your own
 *
 * A value with a space or one of these signs stands in quotes. Unfinished conditions are left out.
 */
export function conditionsToSearch(conditions: readonly QueryCondition[]): string {
  return conditions
    .flatMap(({ field, operator, value }) => {
      const name = /^-|[\s":]/.test(field) ? quoted(field) : field;
      if (isEmptiness(operator)) return `${operator === "empty" ? "" : "-"}${name}:""`;
      const isHalf = listOf(value).some(isNothing) || (Array.isArray(value) && value.length === 0);
      // Of an operator of your own nobody knows here whether it needs a value.
      if (isHalf && isKnown(operator)) return [];
      const text = writeValue(operator, value);
      const isNot = /^(is-not|exclude|not-contains)$/.test(operator) && !text.startsWith("(");
      return `${isNot ? "-" : ""}${name}:${text}`;
    })
    .join(" ");
}

/** Stands around the number of a quoted part while the rest is read. Nobody types it. */
const mark = "\uE000";

function readValue(
  field: QueryField,
  isNot: boolean,
  text: string,
): Pick<QueryCondition, "operator" | "value"> | undefined {
  const held: string[] = [];
  const body = text.replace(/"((?:\\.|[^"\\])*)(?:"|\\?$)/g, (_, inside: string) => {
    held.push(inside.replace(/\\(.)/g, "$1"));
    return `${mark}${held.length - 1}${mark}`;
  });
  const open = (part: string) =>
    part.replace(/\uE000(\d+)\uE000/g, (_, i: string) => held[Number(i)] ?? "");
  /** A value as the field holds it, or `undefined` if it is none of the field's. */
  const one = (part: string): unknown => {
    const plain = open(part);
    if (field.kind === "text") return plain || undefined;
    if (field.kind !== "choice" || !field.options) return comparable(field.kind, plain);
    const folded = fold(plain);
    return (
      field.options.find(({ value }) => value === plain) ??
      field.options.find(({ value, label }) => fold(value) === folded || fold(label) === folded)
    )?.value;
  };
  const several = (operator: Known, parts: readonly string[], alwaysList = false) => {
    const values = parts.map(one);
    return { operator, value: alwaysList || values.length > 1 ? values : values[0] };
  };

  if (body === `${mark}0${mark}` && held[0] === "") {
    return { operator: isNot ? "not-empty" : "empty" };
  }
  const [, own, given = ""] = /^\(([^)]*)\)(.*)$/.exec(body) ?? [];
  if (own !== undefined) {
    const plain = open(given);
    if (isNot) return undefined;
    return { operator: open(own), ...(given && { value: parseJson(plain) ?? plain }) };
  }
  const stars = /^(\*?)([^*]+)(\*?)$/.exec(body);
  if (field.kind === "text" && stars && (stars[1] || stars[3])) {
    const operator = !stars[3]
      ? "ends"
      : !stars[1]
        ? "starts"
        : isNot
          ? "not-contains"
          : "contains";
    return isNot && operator !== "not-contains"
      ? undefined
      : several(operator, [stars[2] as string]);
  }
  if (field.kind === "number" || field.kind === "date") {
    const [, sign = "", rest = ""] = /^([<>]=?)(.+)$/.exec(body) ?? [];
    const operator = bySign[sign]?.[field.kind];
    if (operator) return isNot ? undefined : several(operator, [rest]);
    const ends = body.split("..");
    if (ends.length === 2) return isNot ? undefined : several("between", ends);
  }
  if (field.kind === "choice" && field.multiple) {
    if (body.startsWith("+")) {
      return isNot ? undefined : several("include-all", body.slice(1).split("+"), true);
    }
    return several(isNot ? "exclude" : "include", body.split(","), true);
  }
  return several(isNot ? "is-not" : "is", body.split(","), field.kind === "choice");
}

/**
 * Reads the text of `conditionsToSearch` back, or what somebody typed: fields and options may go by
 * their labels too, in any case. The value of a choice comes back as a list. Every word that is no
 * whole condition on one of the fields comes back in `rest`, to search for.
 */
export function searchToConditions<Row>(
  text: string,
  fields: readonly QueryField<Row>[],
): { conditions: QueryCondition[]; rest: string } {
  const known = fields as readonly QueryField[];
  const conditions: QueryCondition[] = [];
  const rest: string[] = [];
  // A word goes on through the spaces of a quoted part. One that isn't closed goes on to the end,
  // where a single backslash may stand while somebody types.
  const words = /(?:"(?:\\.|[^"\\])*(?:"|\\?$)|[^\s"])+/g;
  for (const [word] of text.replaceAll(mark, "").matchAll(words)) {
    const [, minus, name = "", value = ""] =
      /^(-?)("(?:\\[\s\S]|[^"\\])*"|[^":]+):([\s\S]+)$/.exec(word) ?? [];
    const plain = name.startsWith('"') ? name.slice(1, -1).replace(/\\(.)/g, "$1") : name;
    const folded = fold(plain);
    const field =
      known.find(({ id }) => id === plain) ??
      known.find(({ id, label }) => fold(id) === folded || fold(label) === folded);
    const read = field && value ? readValue(field, minus === "-", value) : undefined;
    const condition = field &&
      read && { id: `${field.id}-${conditions.length + 1}`, field: field.id, ...read };
    if (condition && isConditionComplete(condition, known)) conditions.push(condition);
    else rest.push(word);
  }
  return { conditions, rest: rest.join(" ") };
}
