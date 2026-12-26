import { describe, expect, it } from "vitest";
import {
  type JsonNode,
  JsonNumber,
  jsonText,
  jsonTree,
  parseJson,
  pathOf,
  plainValue,
  writtenValue,
} from "./json-nodes.js";

const parsed = (text: string) => {
  const read = parseJson(text);
  if ("fault" in read) throw new Error(JSON.stringify(read.fault));
  return read.value;
};
const faultOf = (text: string) => {
  const read = parseJson(text);
  return "fault" in read ? [read.fault.line, read.fault.column] : null;
};

describe("a map whose key can't be written", () => {
  const map = new Map<unknown, unknown>([[Object.create(null), 1]]);

  it("still has its lines, and can be copied", () => {
    const { root, childrenOf } = jsonTree(map, { pageSize: 100, sortKeys: false });
    expect(childrenOf(root).map(({ name }) => name)).toEqual(["[object Object]"]);
    expect(JSON.parse(jsonText(map))).toEqual({ "[object Object]": 1 });
  });
});

describe("parseJson", () => {
  it("reads what JSON.parse reads", () => {
    for (const text of [
      '{"a":[1,-2,0.5,true,false,null,"x"],"b":{"c":{}},"d":[]}',
      ' \n\t[ [ ] , { "a" : [ { } ] } ]\r\n',
      '"\\u00e9\\n\\"\\\\\\/ \u00e9 😀 \u007f"',
      '{"a":1,"a":2,"":3}',
      "0",
      "null",
    ]) {
      expect(parsed(text), text).toEqual(JSON.parse(text));
    }
  });

  it("keeps the digits that a number would lose, and the way it is written", () => {
    const read = parsed("[123456789012345678, 0.1, 1.0, 1e3, 1e999, -0]") as unknown[];
    expect(read.map(String)).toEqual(["123456789012345678", "0.1", "1.0", "1e3", "1e999", "-0"]);
    expect(read[1]).toBe(0.1);
    expect(read[0]).toBeInstanceOf(JsonNumber);
  });

  it("counts no column for the mark that some programs put in front", () => {
    expect(parsed("\ufeff[1]")).toEqual([1]);
    expect(faultOf("\ufeff[1,]")).toEqual([1, 4]);
    expect(faultOf("\ufeff[1,\n]")).toEqual([2, 1]);
  });

  it("takes __proto__ for a key like any other", () => {
    const read = parsed('{"__proto__":{"admin":true}}') as object;
    expect(Object.keys(read)).toEqual(["__proto__"]);
    expect(Object.getPrototypeOf(read)).toBe(Object.prototype);
  });

  it("says where a text breaks", () => {
    expect(faultOf('{"a": 1,\n "b": tru }')).toEqual([2, 10]);
    expect(faultOf('{"a": 1,\r\n}')).toEqual([2, 1]);
    expect(faultOf("[1, 2")).toEqual([1, 6]);
    expect(faultOf("[1, 2,]")).toEqual([1, 7]);
    expect(faultOf("[1 2]")).toEqual([1, 4]);
    expect(faultOf('{"a" 1}')).toEqual([1, 6]);
    expect(faultOf("{a: 1}")).toEqual([1, 2]);
    expect(faultOf('["a\nb"]')).toEqual([1, 4]);
    expect(faultOf('["a\\x"]')).toEqual([1, 4]);
    expect(faultOf('{"open')).toEqual([1, 7]);
    expect(faultOf("[-]")).toEqual([1, 3]);
    expect(faultOf("[01]")).toEqual([1, 3]);
    expect(faultOf("{} {}")).toEqual([1, 4]);
    expect(faultOf("hello")).toEqual([1, 1]);
    expect(faultOf("")).toEqual([1, 1]);
  });

  it("finds a fault wherever JSON.parse does, and nowhere else", () => {
    const text = '{"a":[1,-2.5e+3,"x\\n"],"b":{"c":null,"d":true}}';
    for (let at = 0; at < text.length; at += 1) {
      for (const sign of ["", ",", '"', "]", "1", " ", "\\"]) {
        const broken = text.slice(0, at) + sign + text.slice(at + 1);
        let isRight = true;
        try {
          JSON.parse(broken);
        } catch {
          isRight = false;
        }
        expect("value" in parseJson(broken), broken).toBe(isRight);
      }
    }
  });

  it("reads twenty thousand lists in each other, and writes them again", () => {
    const text = "[".repeat(20_000) + "]".repeat(20_000);
    expect(faultOf(text)).toBeNull();
    expect(jsonText(parsed(text)).replace(/\s/g, "")).toBe(text);
  });

  it("reads a text as long as a picture, plain or full of line breaks", () => {
    for (const long of ["A".repeat(5_000_000), 'é\n"'.repeat(1_000_000)]) {
      expect((parsed(JSON.stringify([long])) as string[])[0] === long).toBe(true);
    }
  });
});

const tree = (value: unknown, options = {}) =>
  jsonTree(value, { pageSize: 100, sortKeys: false, ...options });
/** Every line below the top, as its place and what is written there. */
function all(value: unknown, options = {}) {
  const { root, childrenOf } = tree(value, options);
  const lines: [string, string][] = [];
  const visit = (node: JsonNode) => {
    for (const child of childrenOf(node)) {
      lines.push([child.id, child.size ? `${child.kind} ${child.size}` : writtenValue(child)]);
      visit(child);
    }
  };
  visit(root);
  return lines;
}

describe("jsonTree", () => {
  it("gives each line its place", () => {
    expect(all({ items: [{ name: "Ana" }], "a.b": 1, "2x": 2, größe: 3 })).toEqual([
      ["items", "list 1"],
      ["items[0]", "object 1"],
      ["items[0].name", "Ana"],
      ['["a.b"]', "1"],
      ['["2x"]', "2"],
      ["größe", "3"],
    ]);
    expect(all([[1]])).toEqual([
      ["[0]", "list 1"],
      ["[0][0]", "1"],
    ]);
    expect(tree(5).root).toMatchObject({ id: ".", name: "", size: 0, kind: "number" });
  });

  it("opens a long list in parts, whose lines keep their places in the list", () => {
    const { root, childrenOf } = tree({ rows: Array.from({ length: 50_000 }, (_, i) => i) });
    const [rows] = childrenOf(root) as [JsonNode];
    const parts = childrenOf(rows);
    expect(parts).toHaveLength(500);
    expect(parts[1]).toMatchObject({
      id: "rows[100…199]",
      name: "100 … 199",
      kind: "part",
      size: 100,
    });
    const lines = childrenOf(parts[1] as JsonNode);
    expect(lines[0]).toMatchObject({ id: "rows[100]", name: "100", value: 100 });
    expect(plainValue(parts[499] as JsonNode)).toHaveLength(100);
    expect(
      all(
        Array.from({ length: 5 }, (_, i) => i),
        { pageSize: 2 },
      ).map(([id]) => id),
    ).toEqual(["[0…1]", "[0]", "[1]", "[2…3]", "[2]", "[3]", "[4…4]", "[4]"]);
  });

  it("writes the way to a line as code does, from the name of the whole", () => {
    const { root, childrenOf } = tree({ "a.b": [[1, 2, 3]] }, { pageSize: 2 });
    const [key] = childrenOf(root) as [JsonNode];
    const [inner] = childrenOf(key) as [JsonNode];
    const [, part] = childrenOf(inner) as [JsonNode, JsonNode];
    const [last] = childrenOf(part) as [JsonNode];
    expect([root, key, part, last].map((node) => pathOf(node))).toEqual([
      "",
      '["a.b"]',
      '["a.b"][0].slice(2, 3)',
      '["a.b"][0][2]',
    ]);
    expect([root, key, last].map((node) => pathOf(node, "data"))).toEqual([
      "data",
      'data["a.b"]',
      'data["a.b"][0][2]',
    ]);
    const [name] = childrenOf(tree({ name: 1 }).root) as [JsonNode];
    expect([pathOf(name), pathOf(name, "data")]).toEqual(["name", "data.name"]);
  });

  it("names what goes in a circle, and shows twice what stands in two places", () => {
    const shared = { x: 1 };
    const loop: Record<string, unknown> = { a: shared, b: [shared] };
    loop.self = loop;
    (loop.b as unknown[]).push(loop.b);
    expect(all(loop)).toEqual([
      ["a", "object 1"],
      ["a.x", "1"],
      ["b", "list 2"],
      ["b[0]", "object 1"],
      ["b[0].x", "1"],
      ["b[1]", "b"],
      ["self", "."],
    ]);
  });

  it("draws what JSON doesn't know", () => {
    class Money {
      amount = 5;
    }
    const lines = Object.fromEntries(
      all({
        none: undefined,
        day: new Date(0),
        bad: new Date("x"),
        map: new Map<unknown, unknown>([
          ["k", 1],
          [7, 2],
          [{ a: 1 }, 3],
        ]),
        set: new Set(["s"]),
        run: function run() {},
        big: 12n,
        sign: Symbol("s"),
        site: new URL("https://a.example/b"),
        find: /a+/g,
        money: new Money(),
        bytes: new Uint8Array([1, 2]),
        minus: -0,
        empty: {},
      }),
    );
    expect(lines).toMatchObject({
      none: "undefined",
      day: "1970-01-01T00:00:00.000Z",
      bad: "Invalid Date",
      map: "object 3",
      "map.k": "1",
      "map[7]": "2",
      "map[#2]": "3",
      set: "list 1",
      "set[0]": "s",
      run: "ƒ run()",
      big: "12n",
      sign: "Symbol(s)",
      site: "https://a.example/b",
      find: "/a+/g",
      "money.amount": "5",
      bytes: "list 2",
      minus: "-0",
    });
  });

  it("lives through a getter and a toString that throw", () => {
    const hostile = {
      get bad() {
        throw new Error("no entry");
      },
      worse: Object.create({
        toString() {
          throw new Error("no text");
        },
      }),
    };
    expect(all(hostile)).toEqual([
      ["bad", "Error: no entry"],
      ["worse", "[object Object]"],
    ]);
  });

  it("sorts keys when asked, and never the entries of a list", () => {
    expect(all({ b: [2, 1], a: 0 }, { sortKeys: true }).map(([id]) => id)).toEqual([
      "a",
      "b",
      "b[0]",
      "b[1]",
    ]);
  });
});

describe("jsonText", () => {
  it("writes as JSON.stringify does, indented by two", () => {
    const value = {
      a: [1, "x\n", { b: null }, [], {}],
      none: undefined,
      list: [undefined, () => 1],
      day: new Date(0),
      nan: Number.NaN,
    };
    expect(jsonText(value)).toBe(JSON.stringify(value, null, 2));
  });

  it("keeps long numbers, and writes maps, sets and circles", () => {
    const text = '{\n  "id": 123456789012345678\n}';
    expect(jsonText(parsed(text))).toBe(text);
    const loop: Record<string, unknown> = {
      map: new Map([[1, 12n]]),
      set: new Set(["a"]),
      site: new URL("https://a.example/"),
    };
    loop.self = loop;
    expect(JSON.parse(jsonText(loop))).toEqual({
      map: { 1: 12 },
      set: ["a"],
      site: "https://a.example/",
      self: "[circular]",
    });
    expect(jsonText(undefined)).toBe("undefined");
  });
});
