import { describe, expect, test } from "vitest";
import {
  beginCondition,
  filterText,
  isSameCondition,
  placesOf,
  putCondition,
  withEdited,
  withEnd,
  withOperator,
  withOrder,
} from "./filter-bar-conditions.js";
import type { QueryField } from "./query-conditions.js";

const status: QueryField = {
  id: "status",
  label: "Status",
  kind: "choice",
  options: [
    { value: "open", label: "Open" },
    { value: "waiting", label: "Waiting" },
    { value: "paid", label: "Paid" },
  ],
};
const tags: QueryField = { ...status, id: "tags", label: "Tags", multiple: true };
const total: QueryField = { id: "total", label: "Total", kind: "number" };
const name: QueryField = { id: "name", label: "Name", kind: "text" };
const paid: QueryField = { id: "paid", label: "Paid", kind: "boolean" };
const created: QueryField = {
  id: "created",
  label: "Created",
  kind: "date",
  operators: ["is", { value: "last", label: "is in the last", needsValue: true }],
};
const fields = [status, tags, total, name, paid, created];
const chosen = (count: number) => `${count} chosen`;

describe("beginCondition", () => {
  test("a new one has the field's first operator and an id that is free", () => {
    expect(beginCondition(name, [])).toEqual({ id: "name-1", field: "name", operator: "contains" });
    const present = [
      { id: "name-1", field: "name", operator: "is", value: "a" },
      { id: "name-3", field: "name", operator: "is", value: "b" },
    ];
    expect(beginCondition(name, present).id).toBe("name-2");
  });

  test("goes on with the one that is there where two can't both be met", () => {
    const open = { id: "a", field: "status", operator: "is", value: ["open"] };
    const yes = { id: "b", field: "paid", operator: "is", value: true };
    const some = { id: "c", field: "tags", operator: "include", value: ["open"] };
    expect(beginCondition(status, [open])).toBe(open);
    expect(beginCondition(paid, [yes])).toBe(yes);
    expect(beginCondition(tags, [some]).id).toBe("tags-1");
  });
});

describe("withOperator", () => {
  const hundred = { id: "a", field: "total", operator: "more", value: 100 };

  test("keeps a value that fits", () => {
    expect(withOperator(hundred, total, "less")).toEqual({ ...hundred, operator: "less" });
    const two = { id: "a", field: "status", operator: "is", value: ["open", "paid"] };
    expect(withOperator(two, status, "is-not").value).toEqual(["open", "paid"]);
    const either = { id: "a", field: "total", operator: "is", value: [1, 2] };
    expect(withOperator(either, total, "is-not").value).toEqual([1, 2]);
  });

  test("takes one end of a range, or begins one", () => {
    expect(withOperator(hundred, total, "between").value).toEqual([100, undefined]);
    const range = { ...hundred, operator: "between", value: [5, 9] };
    expect(withOperator(range, total, "more").value).toBe(5);
    expect(withOperator(range, total, "is").value).toBe(5);
  });

  test("has none where none is needed, and none again after that", () => {
    const empty = withOperator(hundred, total, "empty");
    expect(empty).toEqual({ id: "a", field: "total", operator: "empty" });
    expect(withOperator(empty, total, "more")).toEqual({ ...empty, operator: "more" });
  });

  test("doesn't hand a value to or from an operator of the field's own", () => {
    const day = { id: "a", field: "created", operator: "is", value: "2026-12-24" };
    expect(withOperator(day, created, "last")).not.toHaveProperty("value");
    const last = { ...day, operator: "last", value: 7 };
    expect(withOperator(last, created, "is")).not.toHaveProperty("value");
    expect(withOperator(last, created, "last").value).toBe(7);
  });
});

test("an editor's value keeps the operator, or asks for the one it needs", () => {
  const not = { id: "a", field: "total", operator: "is-not", value: 1 };
  expect(withEdited(not, total, 2)).toEqual({ ...not, value: 2 });
  expect(withEdited(not, total, [1, 5])).toEqual({ ...not, operator: "between", value: [1, 5] });
  expect(withEdited(not, total, [1, null])).toEqual({ ...not, operator: "at-least", value: 1 });
  expect(withEdited(not, total, null)).toEqual({ ...not, value: undefined });
});

test("a range is typed one end at a time, and ends up the right way round", () => {
  expect(withEnd([], 1, 5)).toEqual([undefined, 5]);
  expect(withEnd([9, undefined], 1, 5)).toEqual([9, 5]);
  const range = (value: unknown) => ({ id: "a", field: "total", operator: "between", value });
  expect(withOrder(range([9, 5])).value).toEqual([5, 9]);
  expect(withOrder(range([10, 9])).value).toEqual([9, 10]);
  expect(withOrder(range([0, -1])).value).toEqual([-1, 0]);
  expect(withOrder(range([9, undefined])).value).toEqual([9, undefined]);
  const days = ["2026-12-24", "2026-01-01"];
  expect(withOrder(range(days)).value).toEqual([...days].reverse());
  expect(withOrder({ ...range([9, 5]), operator: "is" }).value).toEqual([9, 5]);
});

test("a condition is put at its old place, or at the end", () => {
  const [a, b] = [
    { id: "a", field: "name", operator: "is", value: "1" },
    { id: "b", field: "name", operator: "is", value: "2" },
  ];
  const other = { ...a, value: "3" };
  expect(putCondition([a, b], other)).toEqual([other, b]);
  expect(putCondition([a], b)).toEqual([a, b]);
  expect(isSameCondition(a, { ...a })).toBe(true);
  expect(isSameCondition(a, other)).toBe(false);
  expect(isSameCondition(a, undefined)).toBe(false);
});

test("pinned fields come first, in their order, with a condition or without", () => {
  const open = { id: "s", field: "status", operator: "is", value: ["open"] };
  const again = { ...open, id: "s2" };
  const ada = { id: "n", field: "name", operator: "is", value: "Ada" };
  expect(placesOf([ada, open, again], ["total", "status"])).toEqual([
    { key: "field total", field: "total", condition: undefined },
    { key: "field status", field: "status", condition: open },
    { key: "n", condition: ada },
    { key: "s2", condition: again },
  ]);
});

describe("filterText", () => {
  const say = (field: string, operator: string, value?: unknown, words = {}) =>
    filterText({ id: "a", field, operator, value }, fields, { chosen, ...words });

  test("names one value and two, and counts from three on", () => {
    expect(say("status", "is", ["open"])).toEqual({
      sentence: "Status is Open",
      field: "Status",
      operator: "is",
      value: "Open",
    });
    expect(say("status", "is", ["open", "paid"])).toMatchObject({
      operator: "is",
      value: "Open or Paid",
    });
    expect(say("status", "is-not", ["open", "paid", "waiting"])).toEqual({
      sentence: "Status is not Open, Paid, or Waiting",
      field: "Status",
      operator: "is none of",
      value: "3 chosen",
    });
    expect(say("tags", "include-all", ["open", "paid", "waiting"])).toMatchObject({
      operator: "include all of",
      value: "3 chosen",
    });
  });

  test("keeps to the caller's language", () => {
    const value = ["open", "paid", "waiting"];
    const german = { words: { operators: { is: "ist" } }, chosen: (n: number) => `${n} gewählt` };
    expect(say("status", "is", value, german)).toMatchObject({
      operator: "ist",
      value: "3 gewählt",
    });
    expect(
      say("status", "is", value, { ...german, several: { is: "ist eins von" } }),
    ).toMatchObject({ operator: "ist eins von" });
  });

  test("says what is missing, what needs no value and what nobody knows", () => {
    expect(say("total", "empty")).toMatchObject({ operator: "is empty", value: "" });
    expect(say("total", "between", [5, 9])).toMatchObject({ value: "5 and 9" });
    expect(say("total", "more")).toMatchObject({ value: "(not set)" });
    expect(say("colour", "constructor", "red")).toEqual({
      sentence: "colour constructor red",
      field: "colour",
      operator: "constructor",
      value: "red",
    });
  });

  test("leaves the words to a field that describes itself", () => {
    const own = { ...created, describe: () => "is in the last 7 days" };
    const condition = { id: "a", field: "created", operator: "last", value: 7 };
    expect(filterText(condition, [own], { chosen })).toEqual({
      sentence: "Created is in the last 7 days",
      field: "Created",
      operator: "",
      value: "is in the last 7 days",
    });
    // Nothing to say yet, and still something to press.
    const silent = { ...created, describe: () => "" };
    expect(filterText({ ...condition, value: null }, [silent], { chosen }).value).toBe("(not set)");
    const words = { missing: "leer" };
    expect(filterText(condition, [silent], { chosen, words }).value).toBe("leer");
  });
});
