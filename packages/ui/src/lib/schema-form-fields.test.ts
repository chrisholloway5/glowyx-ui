import { describe, expect, it, vi } from "vitest";
import {
  completeValues,
  earlyAnswer,
  type FormFieldSpec,
  type FormSpec,
  groupFields,
  judgeFields,
  problemsIn,
  shownFormFields,
} from "./schema-form-fields.js";

const when = (field: string, operator: string, value?: unknown): FormFieldSpec["showIf"] => ({
  id: "q",
  combinator: "and",
  rules: [{ id: "1", field, operator, value }],
});
const named = (name: string, more: Partial<FormFieldSpec> = {}): FormFieldSpec => ({
  name,
  label: name,
  ...more,
});
const names = (spec: FormSpec, values: Record<string, unknown> = {}) =>
  shownFormFields(spec, values).map(({ name }) => name);

describe("an answer from before React was there", () => {
  const early = (kind: string, text: string, value: string, defaultValue = text) =>
    earlyAnswer(kind, text, { value, defaultValue });

  it("is what stands in the control and wasn't drawn there", () => {
    expect(early("text", "", "Ines")).toBe("Ines");
    expect(early("text", "Ines", "")).toBe("");
    expect(early("select", "", "Pro")).toBe("Pro");
    expect(early("select", "Pro", "")).toBeNull();
    expect(early("number", "1200", "13", "1,200")).toBe(13);
    expect(early("number", "1200", "", "1,200")).toBeNull();
  });

  it("is none where nobody typed, nor where the number depends on the country", () => {
    expect(early("textarea", "One\r\nTwo", "One\nTwo")).toBeUndefined();
    expect(early("number", "1200", "1,200", "1,200")).toBeUndefined();
    expect(early("number", "", "1,5")).toBeUndefined();
    expect(earlyAnswer("text", "", null)).toBeUndefined();
  });
});

describe("the values of a list", () => {
  it("begins each kind with an answer of its type", () => {
    const spec = ["text", "number", "select", "checkbox", "switch", "checkboxes", "phone"].map(
      (kind) => named(kind, { kind }),
    );
    expect(completeValues(spec, {})).toEqual({
      ...{ text: "", number: null, select: null, checkbox: false, switch: false },
      ...{ checkboxes: [], phone: null },
    });
  });

  it("lets the form's values win over a field's default, and keeps what is no field's", () => {
    const spec = [named("a", { defaultValue: "one" }), named("b", { defaultValue: "two" })];
    expect(completeValues(spec, { a: "", id: 7 })).toEqual({ a: "", b: "two", id: 7 });
    // Taken back is an answer, and a key without a value is none.
    expect(completeValues(spec, { a: null, b: undefined })).toEqual({ a: null, b: "two" });
  });
});

describe("which fields are asked for", () => {
  it("compares text, numbers, ticks, options, lists and days", () => {
    const spec = [
      named("land", { kind: "select", options: ["de", "ch"] }),
      named("age", { kind: "number" }),
      named("gift", { kind: "checkbox" }),
      named("tools", { kind: "checkboxes", options: ["saw", "drill"] }),
      named("day", { kind: "date" }),
      named("byLand", { showIf: when("land", "is", "ch") }),
      named("byAge", { showIf: when("age", "less", 18) }),
      named("byGift", { showIf: when("gift", "is", true) }),
      named("byTool", { showIf: when("tools", "include", "saw") }),
      named("byDay", { showIf: when("day", "after", "2026-01-31") }),
    ];
    expect(names(spec).slice(5)).toEqual([]);
    expect(
      names(spec, { land: "ch", age: 17, gift: true, tools: ["saw"], day: "2026-02-01" }).slice(5),
    ).toEqual(["byLand", "byAge", "byGift", "byTool", "byDay"]);
  });

  it("takes a hidden question for one without an answer", () => {
    const spec = [
      named("a", { kind: "checkbox" }),
      named("b", { showIf: when("a", "is", true) }),
      named("c", { showIf: when("b", "not-empty") }),
    ];
    expect(names(spec, { a: true, b: "x" })).toEqual(["a", "b", "c"]);
    expect(names(spec, { a: false, b: "x" })).toEqual(["a"]);
  });

  it("asks a value that belongs to no field, and knows whether a file is there", () => {
    const spec = [
      named("seats", { showIf: when("plan", "is", "team") }),
      named("caption", { showIf: when("photo", "not-empty") }),
    ];
    expect(names(spec, { plan: "team", photo: null })).toEqual(["seats"]);
    expect(names(spec, { plan: "solo", photo: { size: 3 } })).toEqual(["caption"]);
  });

  it("shows a field whose condition is about nothing", () => {
    expect(names([named("a", { showIf: when("gone", "is", "x") })])).toEqual(["a"]);
  });

  it("finds a circle, names it and shows its fields", () => {
    const report = vi.fn();
    const spec = [
      named("a", { showIf: when("b", "empty") }),
      named("b", { showIf: when("a", "empty") }),
    ];
    expect([...judgeFields(spec, { a: "", b: "" }, report)]).toEqual(["a", "b"]);
    expect(report.mock.calls[0]?.[0]).toContain("a → b → a");
  });
});

it("keeps fields with the same conditions together, and the order as it is", () => {
  const groups = groupFields([
    named("a"),
    named("b", { showIf: when("a", "empty") }),
    named("c", { showIf: when("a", "empty") }),
    named("d"),
  ]);
  expect(groups.map(({ fields }) => fields.map(({ name }) => name))).toEqual([
    ["a"],
    ["b", "c"],
    ["d"],
  ]);
});

it("says what is wrong with a list", () => {
  const spec = [
    named("a", { kind: "phone" }),
    named("a", { kind: "stars" }),
    named("b", { showIf: when("gone", "is", "x") }),
  ];
  const problems = problemsIn(spec, {}, ["phone"]);
  expect(problems).toHaveLength(3);
  expect(problems.join()).toMatch(/two fields.*"a".*"stars".*"gone"/s);
  expect(problemsIn([named("a"), named("b", { kind: "phone" })], {}, ["phone"])).toEqual([]);
});
