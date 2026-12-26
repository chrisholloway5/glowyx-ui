import { describe, expect, it } from "vitest";
import { toolCallText } from "./tool-call-text.js";

const written = (value: unknown, isPartial = false) => toolCallText(value, { isPartial }).text;

describe("toolCallText", () => {
  it("leaves a text as it is", () => {
    for (const text of [
      "",
      "Two boats.\n\nOne is late.",
      "<b>12</b>",
      "12",
      "null",
      "{ not JSON",
    ]) {
      expect(written(text)).toBe(text);
    }
  });

  it("writes what is short on one line, and what is long on several", () => {
    expect(written({ place: "Whitby", days: 2, exact: true, note: null })).toBe(
      '{ "place": "Whitby", "days": 2, "exact": true, "note": null }',
    );
    expect(written([1, 2, [3, []], {}])).toBe("[1, 2, [3, []], {}]");
    const value = {
      harbours: [
        { name: "Whitby", tides: ["04:12", "10:42", "16:55"] },
        { name: "Scarborough, the old pier", tides: ["04:20", "10:51", "17:02", "23:14"] },
      ],
      unit: "local time",
    };
    expect(written(value)).toBe(
      [
        "{",
        '  "harbours": [',
        '    { "name": "Whitby", "tides": ["04:12", "10:42", "16:55"] },',
        "    {",
        '      "name": "Scarborough, the old pier",',
        '      "tides": ["04:20", "10:51", "17:02", "23:14"]',
        "    }",
        "  ],",
        '  "unit": "local time"',
        "}",
      ].join("\n"),
    );
    expect(JSON.parse(written(value))).toEqual(value);
  });

  it("writes JSON that comes as text the same way", () => {
    expect(written('  {"place":"Whitby","days":2}\n')).toBe('{ "place": "Whitby", "days": 2 }');
    expect(written('[{"a":1}] and more')).toBe('[{"a":1}] and more');
  });

  it("changes no number that JavaScript can't keep", () => {
    for (const text of ['{"id":12345678901234567890}', '{"at":0.1234567890123456789}']) {
      expect(written(text)).toBe(text);
    }
  });

  it("writes JSON without its end only while that may still come", () => {
    const text = '{"to":"Ann","text":"Dear A';
    expect(written(text)).toBe(text);
    expect(written(text, true)).toBe('{ "to": "Ann", "text": "Dear A" }');
    expect(written("{", true)).toBe("{}");
    expect(written("[oh no", true)).toBe("[oh no");
    expect(written("Dear A", true)).toBe("Dear A");
  });

  it("names what JSON doesn't know, and never throws", () => {
    const circle: Record<string, unknown> = { name: "a", all: [] };
    (circle.all as unknown[]).push(circle, { circle });
    expect(written(circle)).toBe('{ "name": "a", "all": [[Circular], { "circle": [Circular] }] }');
    const twice = { x: 1 };
    expect(written([twice, twice])).toBe('[{ "x": 1 }, { "x": 1 }]');
    expect(written({ big: 12n, not: undefined, nan: Number.NaN, sign: Symbol("s") })).toBe(
      '{ "big": 12n, "not": undefined, "nan": NaN, "sign": Symbol(s) }',
    );
    function answer() {}
    expect(written([answer, () => {}])).toBe("[[Function answer], [Function]]");
    expect(written(new Date(0))).toBe('"1970-01-01T00:00:00.000Z"');
    expect(written(new Date(Number.NaN))).toBe("null");
    expect(written(new RangeError("too far"))).toBe("[RangeError: too far]");
    expect(written([new Map([[1, 2]]), new Uint8Array(3)])).toBe("[[Map], [Uint8Array, 3 bytes]]");
    expect(written(Object.assign(Object.create(null), { a: 1 }))).toBe('{ "a": 1 }');
    const hostile = {
      get secret() {
        throw new Error("no");
      },
      toString() {
        throw new Error("no");
      },
    };
    expect(written(hostile)).toBe('{ "secret": [Error: no], "toString": [Function toString] }');
    const refuses = {
      toJSON() {
        throw new Error("not me");
      },
    };
    expect(written(refuses)).toBe("[Error: not me]");
    const closed = new Proxy(
      {},
      {
        get() {
          throw new Error("closed");
        },
      },
    );
    expect(written({ closed })).toContain("[Error]");
    for (const value of [null, undefined, true, 0, -1.5]) expect(written(value)).toBe(`${value}`);
  });

  it("ends in the depth", () => {
    let value: unknown = 1;
    for (let i = 0; i < 100_000; i++) value = [value];
    expect(written(value)).toContain("…");
  });

  it("shows the marks that turn a line around", () => {
    expect(written({ file: "photo\u202Egnp.exe" })).toBe('{ "file": "photo\\u202egnp.exe" }');
    // A family stays one sign, and Persian keeps its joiners.
    expect(written(["👩‍👧", "می‌روم"])).toBe('["👩‍👧", "می‌روم"]');
  });

  it("stops where it is asked to, and takes no longer for more", () => {
    let read = 0;
    const rows = new Proxy([] as unknown[], {
      get: (target, key) => {
        if (key === "length") return 1_000_000;
        if (typeof key === "string" && /^\d+$/.test(key)) {
          read++;
          return { row: Number(key) };
        }
        return Reflect.get(target, key);
      },
    });
    const { text, isCut } = toolCallText(rows, { limit: 4000 });
    expect(text).toHaveLength(4000);
    expect(isCut).toBe(true);
    expect(read).toBeLessThan(1000);
    expect(toolCallText({ all: "x".repeat(2_000_000) }, { limit: 4000 }).text).toHaveLength(4000);
    expect(toolCallText("x".repeat(4000), { limit: 4000 })).toMatchObject({ isCut: false });
    expect(toolCallText("x".repeat(4001), { limit: 4000 })).toMatchObject({ isCut: true });
    expect(toolCallText("12345😀", { limit: 6 }).text).toBe("12345");
  });
});
