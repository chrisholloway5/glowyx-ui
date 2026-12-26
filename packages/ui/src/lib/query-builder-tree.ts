import {
  isConditionComplete,
  operatorsFor,
  type QueryCondition,
  type QueryField,
  type QueryNode,
} from "./query-conditions.js";

/** What stands in a group: a rule, or another group. */
export type QueryItem = QueryCondition | QueryNode;

/** Where something stands in a query. */
export interface QueryPlace {
  item: QueryItem;
  /** The group it is in. The outermost group is in none. */
  parent: QueryNode | null;
  /** Its number in that group, from 0. */
  at: number;
  /** How many groups are around it: 0 for the outermost one. */
  depth: number;
}

export const isQueryGroup = (item: QueryItem): item is QueryNode => "rules" in item;

/** All that stands in a query, from top to bottom, with the outermost group first. */
export function* queryPlaces(
  item: QueryItem,
  parent: QueryNode | null = null,
  at = 0,
  depth = 0,
): Generator<QueryPlace> {
  yield { item, parent, at, depth };
  if (!isQueryGroup(item)) return;
  for (const [index, one] of item.rules.entries()) yield* queryPlaces(one, item, index, depth + 1);
}

export function findInQuery(query: QueryNode, id: string): QueryPlace | undefined {
  for (const place of queryPlaces(query)) if (place.item.id === id) return place;
  return undefined;
}

/** Gives ids that nothing in the query has yet, one with each call. */
export function queryIds(query: QueryNode): () => string {
  const taken = new Set([...queryPlaces(query)].map(({ item }) => item.id));
  let number = taken.size;
  return () => {
    do number += 1;
    while (taken.has(`rule-${number}`));
    return `rule-${number}`;
  };
}

/** The query with other items in one of its groups. What isn't touched stays the same object. */
function withRules(
  query: QueryNode,
  id: string,
  change: (rules: readonly QueryItem[]) => readonly QueryItem[],
): QueryNode {
  if (query.id === id) return { ...query, rules: change(query.rules) };
  let isChanged = false;
  const rules = query.rules.map((item) => {
    const next = isQueryGroup(item) ? withRules(item, id, change) : item;
    if (next !== item) isChanged = true;
    return next;
  });
  return isChanged ? { ...query, rules } : query;
}

const without = (rules: readonly QueryItem[], at: number) => rules.filter((_, one) => one !== at);
const putAt = (rules: readonly QueryItem[], at: number, ...items: readonly QueryItem[]) => [
  ...rules.slice(0, at),
  ...items,
  ...rules.slice(at),
];

/** Puts a rule or a group into a group, at its end or at a place in it. */
export function addToQuery(
  query: QueryNode,
  group: string,
  item: QueryItem,
  at = Number.POSITIVE_INFINITY,
): QueryNode {
  return withRules(query, group, (rules) => putAt(rules, at, item));
}

/** Puts something else where a rule or a group is. */
export function replaceInQuery(query: QueryNode, id: string, next: QueryItem): QueryNode {
  if (query.id === id) return isQueryGroup(next) ? next : query;
  const place = findInQuery(query, id);
  if (!place?.parent) return query;
  return withRules(query, place.parent.id, (rules) =>
    rules.map((item, at) => (at === place.at ? next : item)),
  );
}

/** Takes a rule or a group out. A group that has nothing in it then goes too, but the outermost stays. */
export function removeFromQuery(query: QueryNode, id: string): QueryNode {
  const place = findInQuery(query, id);
  if (!place?.parent) return query;
  const { parent, at } = place;
  if (parent.rules.length === 1 && parent.id !== query.id) return removeFromQuery(query, parent.id);
  return withRules(query, parent.id, (rules) => without(rules, at));
}

/**
 * Moves something one step up (`-1`) or down (`1`). At the end of its group it comes out of it. A rule
 * goes into a group that is in its way, a group changes places with it. What can't go further stays:
 * then the query is the same object.
 */
export function moveInQuery(query: QueryNode, id: string, step: -1 | 1): QueryNode {
  const place = findInQuery(query, id);
  if (!place?.parent) return query;
  const { item, parent, at } = place;
  const other = parent.rules[at + step];
  if (!other) {
    const outside = findInQuery(query, parent.id);
    if (!outside?.parent) return query;
    const after = outside.at + (step === 1 ? 1 : 0);
    const moved = addToQuery(
      withRules(query, parent.id, (rules) => without(rules, at)),
      outside.parent.id,
      item,
      after,
    );
    return parent.rules.length === 1 ? removeFromQuery(moved, parent.id) : moved;
  }
  if (isQueryGroup(other) && !isQueryGroup(item)) {
    const inside = {
      ...other,
      rules: putAt(other.rules, step === 1 ? 0 : other.rules.length, item),
    };
    return withRules(query, parent.id, (rules) =>
      without(
        rules.map((one) => (one === other ? inside : one)),
        at,
      ),
    );
  }
  return withRules(query, parent.id, (rules) => putAt(without(rules, at), at + step, item));
}

/** Puts a rule into a new group of its own, where others can join it. Its word is the other one. */
export function groupInQuery(query: QueryNode, id: string): QueryNode {
  const place = findInQuery(query, id);
  if (!place?.parent) return query;
  return replaceInQuery(query, id, {
    id: queryIds(query)(),
    combinator: place.parent.combinator === "and" ? "or" : "and",
    rules: [place.item],
  });
}

/** Puts what is in a group in its place. */
export function ungroupInQuery(query: QueryNode, id: string): QueryNode {
  const place = findInQuery(query, id);
  if (!place?.parent || !isQueryGroup(place.item)) return query;
  const { parent, at } = place;
  const { rules: inside } = place.item;
  return withRules(query, parent.id, (rules) => putAt(without(rules, at), at, ...inside));
}

/** Puts a copy behind a rule or a group. All in it has an id of its own. */
export function copyInQuery(query: QueryNode, id: string): QueryNode {
  const place = findInQuery(query, id);
  if (!place?.parent) return query;
  const nextId = queryIds(query);
  const copy = (item: QueryItem): QueryItem =>
    isQueryGroup(item)
      ? { ...item, id: nextId(), rules: item.rules.map(copy) }
      : { ...item, id: nextId() };
  return addToQuery(query, place.parent.id, copy(place.item), place.at + 1);
}

/** The rule before anybody has given it a value. */
export const withoutValue = (rule: QueryCondition): QueryCondition =>
  Object.fromEntries(
    Object.entries(rule).filter(([key]) => key !== "value"),
  ) as unknown as QueryCondition;

/** A rule on a field, with the usual operator and no value yet. */
export function newQueryRule(id: string, field: QueryField): QueryCondition {
  return { id, field: field.id, operator: operatorsFor(field)[0]?.value ?? "is" };
}

/** Whether an operator is of the field's own making. What it takes, no other can read. */
const isOwn = (field: QueryField, operator: string) =>
  field.operators?.some((one) => typeof one !== "string" && one.value === operator) ?? false;

/** Whether the value of a rule means something to a field, under the operator that the rule has. */
const suits = (rule: QueryCondition, field: QueryField) =>
  isConditionComplete({ ...rule, field: field.id }, [field]) &&
  (field.kind !== "choice" ||
    !field.options ||
    [rule.value].flat().every((value) => field.options?.some((one) => one.value === value)));

/**
 * A rule on another field. The operator stays if the new field has it, and the value if it still
 * means something there. `from` is the field it was on, if that is still known.
 */
export function queryRuleWithField(
  rule: QueryCondition,
  field: QueryField,
  from?: QueryField,
): QueryCondition {
  const offered = operatorsFor(field);
  // Nobody has chosen anything on it yet but the field.
  if (from && rule.value === undefined && rule.operator === operatorsFor(from)[0]?.value) {
    return newQueryRule(rule.id, field);
  }
  const operator = offered.some(({ value }) => value === rule.operator)
    ? rule.operator
    : (offered[0]?.value ?? "is");
  const next = {
    ...(operator === rule.operator ? rule : queryRuleWithOperator(rule, field, operator)),
    field: field.id,
  };
  const isAlike = !from || (from.kind === field.kind && !isOwn(from, rule.operator));
  return isAlike && suits(next, field) ? next : withoutValue(next);
}

/** A rule with another operator. A single value becomes the lower end of a range, and the other way round. */
export function queryRuleWithOperator(
  rule: QueryCondition,
  field: QueryField,
  operator: string,
): QueryCondition {
  const { value, ...rest } = rule;
  const next = { ...rest, operator };
  const offered = operatorsFor(field).find((one) => one.value === operator);
  if (value === undefined || !offered?.needsValue) return next;
  if (isOwn(field, operator) || isOwn(field, rule.operator)) return next;
  if (operator === "between") return { ...next, value: [value].flat().slice(0, 2) };
  if (rule.operator !== "between") return { ...next, value };
  const [first] = [value].flat();
  return first === undefined || first === null ? next : { ...next, value: first };
}
