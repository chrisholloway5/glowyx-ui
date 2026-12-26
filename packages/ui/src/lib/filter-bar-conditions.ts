import { editorFilter } from "./data-table-filter-values.js";
import {
  isConditionComplete,
  operatorsFor,
  type QueryCondition,
  type QueryField,
  type QueryTextOptions,
  queryToText,
} from "./query-conditions.js";

/*
 * What Filter Bar does with its conditions: begins one, gives it another operator or value, puts it into
 * the list and says it in words. Kept from the component, so that it can be tested without one.
 */

const isNothing = (value: unknown): value is undefined | null | "" =>
  value === undefined || value === null || value === "";

export const listOf = (value: unknown): readonly unknown[] =>
  Array.isArray(value) ? value : isNothing(value) ? [] : [value];

/** Whether nothing at all has been chosen or typed, not even half of a range. */
export const isEmptyValue = (value: unknown) => listOf(value).every(isNothing);

export const needsValue = (field: QueryField, operator: string) =>
  operatorsFor(field).find(({ value }) => value === operator)?.needsValue ?? true;

/**
 * Whether one condition says all there is to say about a field: "Status is Open" and "Status is Paid"
 * can't both be met, but a text can contain two words.
 */
const isSaidOnce = ({ kind, multiple }: QueryField) =>
  kind === "boolean" || (kind === "choice" && !multiple);

/** A condition to fill in: a new one, or the one that a field has already if a second makes no sense. */
export function beginCondition(
  field: QueryField,
  conditions: readonly QueryCondition[],
): QueryCondition {
  const present = conditions.find((condition) => condition.field === field.id);
  if (present && isSaidOnce(field)) return present;
  const ids = new Set(conditions.map(({ id }) => id));
  let number = 1;
  while (ids.has(`${field.id}-${number}`)) number += 1;
  return {
    id: `${field.id}-${number}`,
    field: field.id,
    operator: operatorsFor(field)[0]?.value ?? "is",
  };
}

/** The condition with another operator, and with its value if that still fits. */
export function withOperator(
  condition: QueryCondition,
  field: QueryField,
  operator: string,
): QueryCondition {
  const { value: before, ...rest } = condition;
  const next = { ...rest, operator };
  if (!needsValue(field, operator)) return next;
  const { id, label, kind, multiple } = field;
  const usual = operatorsFor({ id, label, kind, multiple }).map(({ value }) => value);
  const isOwn = (one: string) => !usual.includes(one);
  // What an operator of the field's own takes is only known to its editor.
  if (condition.operator !== operator && (isOwn(operator) || isOwn(condition.operator)))
    return next;
  const values = listOf(before);
  if (values.length === 0) return next;
  if (kind === "choice") return { ...next, value: before };
  if (operator === "between") return { ...next, value: [values[0], values[1]] };
  const takesSeveral = operator === "is" || operator === "is-not";
  return {
    ...next,
    value: takesSeveral && condition.operator !== "between" ? before : values[0],
  };
}

/** The condition with what a field's own editor gives, which may ask for another operator. */
export function withEdited(
  condition: QueryCondition,
  field: QueryField,
  value: unknown,
): QueryCondition {
  if (isEmptyValue(value)) return { ...condition, value: undefined };
  const isRange = Array.isArray(value) && (field.kind === "number" || field.kind === "date");
  const next = { ...condition, value };
  if ((!isRange || condition.operator === "between") && isConditionComplete(next, [field])) {
    return next;
  }
  return { ...condition, ...editorFilter(field, value) };
}

/** The two ends of a range, one of them another. */
export const withEnd = (values: readonly unknown[], at: number, value: unknown) =>
  [0, 1].map((end) => (end === at ? value : values[end]));

/** A range from its smaller end to its larger one, whichever was typed first. */
export function withOrder(condition: QueryCondition): QueryCondition {
  const [one, other] = listOf(condition.value) as [number?, number?];
  // Days are compared as they are written.
  return condition.operator === "between" && !isNothing(one) && !isNothing(other) && one > other
    ? { ...condition, value: [other, one] }
    : condition;
}

/** The list with this condition at its old place, or at the end. */
export function putCondition(
  conditions: readonly QueryCondition[],
  condition: QueryCondition,
): QueryCondition[] {
  return conditions.some(({ id }) => id === condition.id)
    ? conditions.map((one) => (one.id === condition.id ? condition : one))
    : [...conditions, condition];
}

export const isSameCondition = (
  one: QueryCondition | undefined,
  other: QueryCondition | undefined,
) =>
  one?.operator === other?.operator && JSON.stringify(one?.value) === JSON.stringify(other?.value);

/** A chip to draw: a condition, or a field that has none and is always in sight. */
export interface FilterPlace {
  key: string;
  condition?: QueryCondition | undefined;
  field?: string | undefined;
}

/** First the pinned fields, each with its condition or without, then the other conditions. */
export function placesOf(
  conditions: readonly QueryCondition[],
  pinned: readonly string[],
): FilterPlace[] {
  const first = new Map<string, QueryCondition>();
  for (const condition of conditions) {
    if (pinned.includes(condition.field) && !first.has(condition.field)) {
      first.set(condition.field, condition);
    }
  }
  const taken = new Set(first.values());
  return [
    // The same key with and without a condition: it is one chip that is filled in.
    ...pinned.map((field) => ({ key: `field ${field}`, field, condition: first.get(field) })),
    ...conditions
      .filter((condition) => !taken.has(condition))
      .map((condition) => ({ key: condition.id, condition })),
  ];
}

/** The words of the operators once so many values are chosen that only their number is said. */
const ofSeveral: Readonly<Record<string, string>> = {
  is: "is any of",
  "is-not": "is none of",
  include: "include any of",
  exclude: "include none of",
};

export interface FilterTextOptions extends QueryTextOptions {
  /** Default "3 chosen". */
  chosen: (count: number) => string;
  /** The operators for three values and more, by their name. */
  several?: Readonly<Record<string, string>> | undefined;
}

export interface FilterText {
  /** The whole of it: "Status is Open, Waiting, or Paid". */
  sentence: string;
  field: string;
  /** Empty when the field describes its conditions itself. */
  operator: string;
  /** As short as a chip needs it: "3 chosen". Empty when the operator says it all. */
  value: string;
}

/** What a chip says, in its parts and as a sentence. */
export function filterText(
  condition: QueryCondition,
  fields: readonly QueryField[],
  { chosen, several = {}, ...options }: FilterTextOptions,
): FilterText {
  const { words = {} } = options;
  const field = fields.find(({ id }) => id === condition.field);
  const sentence = queryToText(condition, fields, options);
  const name = field?.label ?? condition.field;
  const own = field?.describe?.(condition, options);
  if (own !== undefined) {
    return { sentence, field: name, operator: "", value: own || (words.missing ?? "(not set)") };
  }

  let parts = { field: name, operator: "", value: "" };
  const plain = field && { ...field, describe: () => undefined };
  queryToText(condition, plain ? [plain] : [], {
    ...options,
    words: {
      ...words,
      sentence(given) {
        parts = given;
        return "";
      },
    },
  });
  const count = listOf(condition.value).length;
  if (count < 3 || !parts.value) return { sentence, ...parts };
  const { operator } = condition;
  const wordOf = (list: Readonly<Record<string, string>> | undefined) =>
    list && Object.hasOwn(list, operator) ? list[operator] : undefined;
  return {
    sentence,
    field: name,
    // Whoever says "is" in another language doesn't want "is any of" in English.
    operator:
      wordOf(several) ??
      (wordOf(words.operators) === undefined ? wordOf(ofSeveral) : undefined) ??
      parts.operator,
    value: chosen(count),
  };
}
