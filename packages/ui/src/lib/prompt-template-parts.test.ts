import { describe, expect, it } from "vitest";
import { fillPromptTemplate, parsePromptTemplate } from "./prompt-template-parts.js";

const text = (text: string) => ({ type: "text", text });
const gap = (name: string) => ({ type: "gap", name });

describe("parsePromptTemplate", () => {
  it.each([
    [
      "Write a {tone} reply to { first name }.",
      [text("Write a "), gap("tone"), text(" reply to "), gap("first name"), text(".")],
    ],
    ["", []],
    ["No gaps", [text("No gaps")]],
    ["{a}{b}", [gap("a"), gap("b")]],
    ["{größe}", [gap("größe")]],
  ])("cuts %j", (template, parts) => {
    expect(parsePromptTemplate(template)).toEqual(parts);
  });

  it("takes double braces for plain ones", () => {
    expect(parsePromptTemplate("Use {{name}} and {{{name}}}")).toEqual([
      text("Use {name} and {"),
      gap("name"),
      text("}"),
    ]);
  });

  it("leaves braces that hold no name", () => {
    for (const plain of ['{"a": 1}', "{}", "{1, 2}", "a { b", "} c {", "{a\nb}"])
      expect(parsePromptTemplate(plain)).toEqual([text(plain)]);
  });
});

describe("fillPromptTemplate", () => {
  it("puts each value in once, as it is", () => {
    const values = { tone: "{name} $& {{", name: "Ada" };
    expect(fillPromptTemplate("{tone} to {name}, {name}", values)).toEqual({
      text: "{name} $& {{ to Ada, Ada",
      missing: [],
    });
  });

  it("names what is missing once, and never sends the name of a gap", () => {
    const filled = fillPromptTemplate("{a} and {b}, {a}", { b: "  " });
    expect(filled.missing).toEqual(["a", "b"]);
    expect(filled.text).not.toMatch(/[ab{}]\b/);
  });

  it("lets an optional gap go without a trace, and uses what a field begins with", () => {
    const fields = { tone: { required: false }, name: { defaultValue: "Ada" } };
    expect(fillPromptTemplate("A {tone} reply to {name} {tone}.", {}, fields)).toEqual({
      text: "A reply to Ada.",
      missing: [],
    });
    expect(fillPromptTemplate("{tone} Hello\n{tone}", {}, fields).text).toBe("Hello\n");
    expect(fillPromptTemplate("{name}", { name: "" }, fields).missing).toEqual(["name"]);
  });

  it("knows no value for the names that every object has", () => {
    expect(fillPromptTemplate("{constructor}", {}).missing).toEqual(["constructor"]);
  });
});
