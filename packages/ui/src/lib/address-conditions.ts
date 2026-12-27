import {
  conditionsToSearch,
  isConditionComplete,
  type QueryCondition,
  type QueryField,
  searchToConditions,
} from "./query-conditions.js";

/*
 * One condition as the text of a parameter: `status=paid,late`, and `-status=paid` for "is not". The
 * words are those of query-conditions, and the name of the parameter says the field. For a table's
 * address and a dashboard's, so that a filter looks the same in both.
 */

/** A field with a name that has no sign in it. */
const plainly = <Row>(field: QueryField<Row>): QueryField<Row> => ({ ...field, id: "x" });

/** The one condition that a text says, or `undefined` for none or more. */
function readOne<Row>(isNot: boolean, text: string, field: QueryField<Row>) {
  const { conditions, rest } = searchToConditions(`${isNot ? "-" : ""}x:${text}`, [plainly(field)]);
  return rest || conditions.length !== 1 ? undefined : conditions[0];
}

/** What a text says of a field, and what of it nobody knows. The caller names the condition. */
export function readConditionText<Row>(
  isNot: boolean,
  text: string,
  field: QueryField<Row>,
): { condition: QueryCondition | undefined; lost: string } {
  const whole = readOne(isNot, text, field);
  if (whole) return { condition: whole, lost: "" };
  // An option that is gone takes only itself away.
  const parts = [""];
  let isQuoted = false;
  for (const [sign] of text.matchAll(/\\[\s\S]|[\s\S]/g)) {
    if (sign === '"') isQuoted = !isQuoted;
    if (sign === "," && !isQuoted) parts.push("");
    else parts[parts.length - 1] += sign;
  }
  const good = new Set(parts.filter((part) => readOne(isNot, part, field)));
  const condition =
    parts.length > 1 && good.size > 0 ? readOne(isNot, [...good].join(","), field) : undefined;
  return {
    condition,
    lost: condition ? parts.filter((part) => part && !good.has(part)).join(",") : text,
  };
}

/** The day a `Date` is here, as everywhere else in a table. JSON would write the day it is in London. */
const plainDay = (value: unknown) =>
  value instanceof Date ? value.toLocaleDateString("sv") : value;

/** A condition as the text of a parameter, or `undefined` while it isn't whole. */
export function writeConditionText<Row>(
  { operator, value }: Pick<QueryCondition, "operator" | "value">,
  field: QueryField<Row>,
): { isNot: boolean; text: string } | undefined {
  const condition: QueryCondition = {
    id: "x",
    field: "x",
    operator,
    value: Array.isArray(value) ? value.map(plainDay) : plainDay(value),
  };
  if (!isConditionComplete(condition, [plainly(field)])) return undefined;
  const said = conditionsToSearch([condition]);
  const isNot = said.startsWith("-");
  const text = said.slice(isNot ? 3 : 2);
  if (readOne(isNot, text, field)?.operator === operator) return { isNot, text };
  // An operator that is new to this kind of field, whose short form would say something else.
  const json = JSON.stringify(condition.value) ?? "";
  return { isNot: false, text: `(${operator})"${json.replace(/["\\]/g, "\\$&")}"` };
}
