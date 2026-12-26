import { describe, expect, expectTypeOf, it } from "vitest";
import { type PartialJson, type PartialJsonValue, parsePartialJson } from "./partial-json.js";

const recipe = {
  title: 'Leek "and" potato soup\n\u00e9\ud83c\udf72 \\',
  minutes: 35,
  "price.min": -1.5e-3,
  vegan: true,
  note: null,
  tags: [],
  extra: {},
  steps: [
    { text: "Slice the leeks.", done: false },
    { text: "Simmer.", done: true },
  ],
};

/** Every value that a prefix gives, but for a string that is still open, is one of the whole. */
function expectPartOf(part: unknown, whole: unknown): void {
  if (Array.isArray(part)) {
    expect(Array.isArray(whole)).toBe(true);
    part.forEach((each, index) => {
      expectPartOf(each, (whole as unknown[])[index]);
    });
  } else if (part && typeof part === "object") {
    for (const [key, each] of Object.entries(part)) {
      expect(whole).toHaveProperty([key]);
      expectPartOf(each, (whole as Record<string, unknown>)[key]);
    }
  } else if (typeof part === "string") {
    expect((whole as string).startsWith(part)).toBe(true);
  } else {
    expect(part).toBe(whole);
  }
}

describe("parsePartialJson", () => {
  it.each([
    ["on one line", JSON.stringify(recipe)],
    ["on many lines", JSON.stringify(recipe, null, 2)],
    ["with escaped letters", JSON.stringify(recipe).replace("\ud83c\udf72", "\\ud83C\\uDf72")],
  ])("reads every prefix of a text %s", (_, text) => {
    for (let end = 1; end < text.length; end++) {
      const { value, state } = parsePartialJson(text.slice(0, end));
      expect(state).toBe("partial");
      expectPartOf(value, recipe);
    }
    const last = parsePartialJson(text);
    expect(last.state).toBe("complete");
    expect(last.value).toEqual(recipe);
  });

  it("says which values have fully arrived", () => {
    const { value, complete } = parsePartialJson(
      '{"title":"Soup","price.min":2,"steps":[{"text":"Slice","done":true},{"text":"Sim',
    );
    expect(value).toEqual({
      title: "Soup",
      "price.min": 2,
      steps: [{ text: "Slice", done: true }, { text: "Sim" }],
    });
    expect([...complete]).toEqual([
      "title",
      '["price.min"]',
      "steps[0].text",
      "steps[0].done",
      "steps[0]",
    ]);
    expect(parsePartialJson('[[1],{"é":2}]').complete).toEqual(
      new Set(["[0][0]", "[0]", "[1].é", "[1]", ""]),
    );
  });

  it.each(["-", "3", "35", "35.", "35.5", "3e", "3e+", "t", "fals", "nul"])(
    "leaves out %s until the rest is known",
    (half) => {
      const { value, state } = parsePartialJson(`{"done":1,"next":${half}`);
      expect([value, state]).toEqual([{ done: 1 }, "partial"]);
    },
  );

  it("gives a figure once something follows it", () => {
    expect(parsePartialJson('{"minutes":35 ').value).toEqual({ minutes: 35 });
    expect(parsePartialJson("[35,").value).toEqual([35]);
  });

  it("leaves out a key without a value", () => {
    for (const text of ['{"a":1,"b', '{"a":1,"b"', '{"a":1,"b":', '{"a":1,', '{"a":1']) {
      expect(parsePartialJson(`${text}`).value).toEqual(text === '{"a":1' ? {} : { a: 1 });
    }
  });

  it("never shows half a letter", () => {
    const at = (text: string) => parsePartialJson(`["Hi ${text}`).value;
    for (const half of ["\\", "\\u", "\\u00", "\\ud83c", "\\ud83c\\", "\\ud83c\\udf7", "\ud83c"]) {
      expect(at(half)).toEqual(["Hi "]);
    }
    expect(at("\\u00e9")).toEqual(["Hi é"]);
    expect(at("\\ud83c\\udf72")).toEqual(["Hi \ud83c\udf72"]);
  });

  it.each([
    ["a fence", '```json\n{"a":[1]}\n```\nEnjoy!'],
    ["a fence after words with a bracket", 'Here [as asked]:\n\n```\n{"a":[1]}\n```'],
    ["words", 'Here is your recipe: {"a":[1]} Enjoy {it}!'],
    ["words with brackets", 'The {recipe} [as asked]: {"a":[1]}'],
    ["a byte order mark", '\ufeff {"a":[1]}'],
  ])("reads JSON in %s", (_, text) => {
    const result = parsePartialJson(text);
    expect([result.value, result.state]).toEqual([{ a: [1] }, "complete"]);
  });

  it("keeps a fence inside a string", () => {
    const text = JSON.stringify({ code: '```json\n{"b":2}\n```' }, null, 2);
    expect(parsePartialJson(text).value).toEqual(JSON.parse(text));
  });

  it.each(["", "  \n", "```json\n", "Sure, here it is:", "Sure [as asked"])(
    "is empty before any JSON: %j",
    (text) => {
      expect(parsePartialJson(text)).toEqual({
        value: undefined,
        complete: new Set(),
        state: "empty",
      });
    },
  );

  it.each([
    ['{"a":1,"b":oops,"c":3}', { a: 1 }],
    ['{"a":1 "b":2}', { a: 1 }],
    ['{"a":1,}', { a: 1 }],
    ['{"a":[1,2}', { a: [1, 2] }],
    ["[1,01,2]", [1]],
    ["[1,2.x", [1]],
    ["[1,+2]", [1]],
    ["[true,truex]", [true]],
    ['["ab\\x"]', ["ab"]],
    ['["ab\ncd"]', ["ab"]],
    ['["ab\\u00zz"]', ["ab"]],
    ["{'a':1}", {}],
    ["{a:1}", {}],
    ["[,", []],
  ])("keeps the last good value of %s", (text, value) => {
    expect(() => JSON.parse(text)).toThrow();
    const result = parsePartialJson(text);
    expect([result.value, result.state]).toEqual([value, "invalid"]);
    expect(result.complete.has("")).toBe(false);
  });

  it("makes __proto__ an ordinary key", () => {
    const { value } = parsePartialJson<Record<string, unknown>>(
      '{"__proto__":{"admin":true},"constructor":1}',
    );
    expect(Object.keys(value ?? {})).toEqual(["__proto__", "constructor"]);
    expect(Object.getPrototypeOf(value)).toBe(Object.prototype);
    expect((value as { admin?: boolean }).admin).toBeUndefined();
    expect({}).not.toHaveProperty("admin");
  });

  it("lets the last of two equal keys win, and says it hasn't arrived", () => {
    const first = '{"a":{"b":1},"ab":1,"a":';
    expect(parsePartialJson(first).complete).toEqual(new Set(["a.b", "a", "ab"]));
    const { value, complete } = parsePartialJson(`${first}{"c":"x`);
    expect(value).toEqual({ a: { c: "x" }, ab: 1 });
    expect(complete).toEqual(new Set(["ab"]));
  });

  it("stops at 200 levels", () => {
    const nested = (levels: number) => "[".repeat(levels) + "]".repeat(levels);
    expect(parsePartialJson(nested(200)).state).toBe("complete");
    expect(parsePartialJson(nested(201)).state).toBe("invalid");
    expect(parsePartialJson("[".repeat(100_000)).state).toBe("invalid");
  });

  it("reads a long text", () => {
    const long = { text: 'a "word"\n'.repeat(100_000) };
    expect(parsePartialJson(JSON.stringify(long)).value).toEqual(long);
  });

  it("says in its type what may be missing", () => {
    interface Recipe {
      title: string;
      level: "easy" | "hard";
      steps: { text: string }[];
    }
    type Part = PartialJsonValue<Recipe>;
    expectTypeOf<Part["title"]>().toEqualTypeOf<string | undefined>();
    // Half a word is none of the two.
    expectTypeOf<Part["level"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<Part["steps"]>().toEqualTypeOf<{ text?: string | undefined }[] | undefined>();
    const result = parsePartialJson<Recipe>("{}") as PartialJson<Recipe>;
    if (result.state === "complete") expectTypeOf(result.value).toEqualTypeOf<Recipe>();
    if (result.state === "partial") expectTypeOf(result.value).toEqualTypeOf<Part>();
    if (result.state === "empty") expectTypeOf(result.value).toEqualTypeOf<undefined>();
  });
});
