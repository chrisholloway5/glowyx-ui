import { describe, expect, it } from "vitest";
import {
  errorsFromIssues,
  type FormDataOptions,
  type FormIssue,
  fieldName,
  readFormData,
} from "./form-data.js";

function sent(...entries: [name: string, value: string | File][]): FormData {
  const data = new FormData();
  for (const [name, value] of entries) data.append(name, value);
  return data;
}

const read = (entries: [string, string | File][], options?: FormDataOptions) =>
  readFormData(sent(...entries), options);

describe("readFormData", () => {
  it.each<[string, [string, string][], unknown]>([
    ["nothing", [], {}],
    ["a plain name", [["city", "Bath"]], { city: "Bath" }],
    [
      "a group",
      [
        ["owner.name", "Ada"],
        ["owner.city", "Bath"],
      ],
      { owner: { name: "Ada", city: "Bath" } },
    ],
    ["a group in brackets", [["owner[name]", "Ada"]], { owner: { name: "Ada" } }],
    [
      "a list of groups",
      [
        ["guests[0].email", "a"],
        ["guests[1].email", "b"],
      ],
      { guests: [{ email: "a" }, { email: "b" }] },
    ],
    [
      "a list of texts",
      [
        ["tags[1]", "b"],
        ["tags[0]", "a"],
      ],
      { tags: ["a", "b"] },
    ],
    [
      "a list in a list",
      [
        ["grid[0][0]", "a"],
        ["grid[0][1]", "b"],
      ],
      { grid: [["a", "b"]] },
    ],
    [
      "a name sent twice",
      [
        ["tags", "a"],
        ["tags", "b"],
      ],
      { tags: ["a", "b"] },
    ],
    ["a name that ends in []", [["tags[]", "a"]], { tags: ["a"] }],
    ["a number as a key", [["years.2026", "a"]], { years: { "2026": "a" } }],
    [
      "a name that isn't written like that",
      [
        ["a[", "1"],
        ["b..c", "2"],
        ["[0].d", "3"],
        ["", "4"],
      ],
      { "a[": "1", "b..c": "2", "[0].d": "3", "": "4" },
    ],
    [
      "a name inside another field",
      [
        ["city", "Bath"],
        ["city.name", "x"],
      ],
      { city: "Bath" },
    ],
    [
      "a field over a group",
      [
        ["city.name", "Bath"],
        ["city", "x"],
      ],
      { city: { name: "Bath" } },
    ],
    [
      "a list that is a group too",
      [
        ["a[0]", "1"],
        ["a.b", "2"],
      ],
      { a: ["1"] },
    ],
  ])("reads %s", (_name, entries, object) => {
    expect(read(entries)).toEqual(object);
  });

  it("reads the search of an address", () => {
    expect(readFormData(new URLSearchParams("tag=a&tag=b&page.size=20"))).toEqual({
      tag: ["a", "b"],
      page: { size: "20" },
    });
  });

  it("closes the gap of a removed row, in the order of the numbers", () => {
    expect(
      read([
        ["guests[10].name", "Cy"],
        ["guests[2].name", "Bo"],
        ["guests[0].name", "Al"],
      ]),
    ).toEqual({
      guests: [{ name: "Al" }, { name: "Bo" }, { name: "Cy" }],
    });
  });

  it("makes no list as long as a crafted number", () => {
    expect(read([["a[999999999999999]", "x"]])).toEqual({ a: ["x"] });
  });

  it("leaves texts as they are: an empty one, a leading zero, the word true", () => {
    expect(
      read([
        ["note", ""],
        ["postcode", "01234"],
        ["answer", "true"],
      ]),
    ).toEqual({
      note: "",
      postcode: "01234",
      answer: "true",
    });
  });

  it("converts the numbers it is told to, also in rows", () => {
    const entries: [string, string][] = [
      ["age", " 42 "],
      ["price", "-1.5e2"],
      ["empty", ""],
      ["wrong", "12 apples"],
      ["hex", "0x10"],
      ["guests[3].age", "7"],
      ["scores", "1"],
      ["scores", "2"],
    ];
    const numbers = ["age", "price", "empty", "wrong", "hex", "guests[].age", "scores"];
    const values = read(entries, { numbers });
    expect(values).toEqual({
      age: 42,
      price: -150,
      wrong: "12 apples",
      hex: "0x10",
      guests: [{ age: 7 }],
      scores: [1, 2],
    });
    expect(values).not.toHaveProperty("empty");
  });

  it("keeps the place of an empty number in a list of rows", () => {
    expect(
      read(
        [
          ["n[0]", "1"],
          ["n[1]", ""],
          ["n[2]", "3"],
        ],
        { numbers: ["n"] },
      ),
    ).toEqual({
      n: [1, undefined, 3],
    });
  });

  it("says true or false for a box, never nothing", () => {
    const booleans = ["news", "terms", "off", "settings.dark", "guests[].vip"];
    const entries: [string, string][] = [
      ["terms", "on"],
      ["off", "false"],
      ["guests[0].name", "Al"],
      ["guests[1].name", "Bo"],
      ["guests[1].vip", "yes"],
    ];
    expect(read(entries, { booleans })).toEqual({
      news: false,
      terms: true,
      off: false,
      settings: { dark: false },
      guests: [
        { name: "Al", vip: false },
        { name: "Bo", vip: true },
      ],
    });
    // With a hidden "false" before the box, as some frameworks send it.
    expect(
      read(
        [
          ["terms", "false"],
          ["terms", "true"],
        ],
        { booleans },
      ),
    ).toHaveProperty("terms", true);
    expect(read([], { booleans: ["guests[].vip"] })).toEqual({});
  });

  it("gives a list for one tick, several and none", () => {
    const arrays = ["days", "guests", "rooms[].beds"];
    expect(
      read(
        [
          ["days", "mon"],
          ["rooms[0].name", "A"],
        ],
        { arrays },
      ),
    ).toEqual({
      days: ["mon"],
      guests: [],
      rooms: [{ name: "A", beds: [] }],
    });
    expect(
      read(
        [
          ["days", "mon"],
          ["days", "tue"],
        ],
        { arrays },
      ).days,
    ).toEqual(["mon", "tue"]);
    expect(read([], { arrays: ["days", "days[]"] })).toEqual({ days: [] });
  });

  it.each(["tags", "tags[]"])("makes no list of each row that has a number: %s", (name) => {
    const rows: [string, string][] = [
      ["tags[0]", "a"],
      ["tags[1]", "b"],
    ];
    expect(read(rows, { arrays: [name] })).toEqual({ tags: ["a", "b"] });
  });

  it("knows a field by either way to write its name", () => {
    const entries: [string, string][] = [
      ["owner[age]", "4"],
      ["guests[0][age]", "5"],
    ];
    expect(
      read(entries, {
        numbers: ["owner.age", "guests[].age"],
        booleans: ["guests[][vip]", "prices[example.com]"],
      }),
    ).toEqual({
      owner: { age: 4 },
      guests: [{ age: 5, vip: false }],
      prices: { "example.com": false },
    });
  });

  it("keeps a number too large to hold as a text", () => {
    expect(read([["n", "1e999"]], { numbers: ["n"] })).toEqual({ n: "1e999" });
  });

  it("is quick with a long text that is almost a number", () => {
    const text = `${"1".repeat(40_000)}x`;
    const start = performance.now();
    expect(read([["n", text]], { numbers: ["n"] })).toEqual({ n: text });
    // Seconds, if the pattern tries every way to split the digits.
    expect(performance.now() - start).toBeLessThan(500);
  });

  it("keeps files, and leaves out an input that nobody used", () => {
    const photo = new File(["x"], "photo.png", { type: "image/png" });
    const none = new File([], "");
    const values = read(
      [
        ["photo", photo],
        ["scan", none],
        ["more", none],
      ],
      { arrays: ["more"], booleans: ["photo.nested"] },
    );
    expect(values.photo).toBeInstanceOf(File);
    expect((values.photo as File).name).toBe("photo.png");
    expect(values).not.toHaveProperty("scan");
    expect(values.more).toEqual([]);
  });

  it("does not let a crafted name reach what all objects share", () => {
    const values = read(
      [
        ["__proto__.admin", "1"],
        ["constructor.prototype.admin", "1"],
        ["a.__proto__.admin", "1"],
        ["a[__proto__]", "1"],
        ["__proto__", "1"],
        ["toString", "mine"],
      ],
      { booleans: ["__proto__.root", "valueOf"] },
    );
    expect({}).not.toHaveProperty("admin");
    expect({}).not.toHaveProperty("root");
    expect(Object.getPrototypeOf(values)).toBe(Object.prototype);
    expect(Object.keys(values).sort()).toEqual(["toString", "valueOf"]);
  });

  it("does not run out of stack on a crafted name", () => {
    const name = `a${"[0]".repeat(100_000)}`;
    expect(read([[name, "x"]])).toEqual({ [name]: "x" });
  });
});

describe("fieldName", () => {
  it.each<[(string | number)[], string]>([
    [["email"], "email"],
    [["guests", 0, "email"], "guests[0].email"],
    [["grid", 1, 2], "grid[1][2]"],
    [["prices", "example.com", 0], "prices[example.com][0]"],
    [[], ""],
  ])("writes %j", (path, name) => {
    expect(fieldName(path)).toBe(name);
  });

  it("writes names that readFormData reads back", () => {
    const name = fieldName(["prices", "example.com", 0, "amount"]);
    expect(read([[name, "5"]])).toEqual({ prices: { "example.com": [{ amount: "5" }] } });
  });
});

describe("errorsFromIssues", () => {
  // The same complaint as three schema libraries put it.
  const path = ["guests", 0, "email"];
  const shapes: Record<string, FormIssue & Record<string, unknown>> = {
    keys: { code: "invalid_format", path, message: "Enter an address" },
    "objects with a key": {
      kind: "validation",
      path: path.map((key) => ({ type: "object", key, value: "" })),
      message: "Enter an address",
    },
    "a list of its own": {
      path: Object.assign([...path], { cache: {} }),
      message: "Enter an address",
      problem: "must be an address",
    },
  };

  it.each(Object.entries(shapes))("reads a path of %s", (_name, issue) => {
    expect(errorsFromIssues([issue])).toEqual({
      errors: { "guests[0].email": "Enter an address" },
      rest: [],
    });
  });

  it("takes the first of several for one field, whatever the field is called", () => {
    const issues = ["Too short", "No digit"].map((message) => ({ message, path: ["constructor"] }));
    expect(errorsFromIssues(issues).errors).toEqual({ constructor: "Too short" });
  });

  it("puts what belongs to no field into the rest", () => {
    const { errors, rest } = errorsFromIssues([
      { message: "This link has expired" },
      { message: "Not today", path: [] },
    ]);
    expect(errors).toEqual({});
    expect(rest).toEqual(["This link has expired", "Not today"]);
  });

  it("finds a row by the number it was sent with", () => {
    const data = sent(["guests[0].email", "a"], ["guests[2].email", "b"]);
    const issues = [
      { message: "Taken", path: ["guests", 1, "email"] },
      // An unticked box of the same row, which sent nothing.
      { message: "Tick it", path: ["guests", 1, "terms"] },
    ];
    expect(errorsFromIssues(issues, { data }).errors).toEqual({
      "guests[2].email": "Taken",
      "guests[2].terms": "Tick it",
    });
  });

  it("gives an issue inside a value to the field that sent it", () => {
    const data = sent(["tags[]", "a"], ["tags[]", ""], ["when", "2026-01-01"]);
    const issues = [
      { message: "Empty", path: ["tags", 1] },
      { message: "Too early", path: ["when", "start"] },
    ];
    expect(errorsFromIssues(issues, { data }).errors).toEqual({
      "tags[]": "Empty",
      when: "Too early",
    });
  });

  it("knows from the fields what has no place beside one", () => {
    const issues = [
      { message: "Sign in again", path: ["session", "user"] },
      { message: "Tick it", path: ["terms"] },
      { message: "Taken", path: ["guests", 3, "email"] },
      { message: "Too many", path: ["guests"] },
    ];
    const fields = ["terms", "guests[].email"];
    expect(errorsFromIssues(issues, { fields })).toEqual({
      errors: { terms: "Tick it", "guests[3].email": "Taken" },
      rest: ["Sign in again", "Too many"],
    });
  });

  it("gives the name as the form writes it, also when the field sent nothing", () => {
    const issues = [
      { message: "Pick one", path: ["tags"] },
      { message: "Taken", path: ["guests", 1, "email"] },
      { message: "Unknown", path: ["days", 2] },
    ];
    const fields = ["tags[]", "guests[][email]", "days"];
    const errors = { "tags[]": "Pick one", "guests[1][email]": "Taken", days: "Unknown" };
    expect(errorsFromIssues(issues, { fields })).toEqual({ errors, rest: [] });
    expect(errorsFromIssues(issues, { fields, data: sent() })).toEqual({ errors, rest: [] });
  });

  it("tells the rows of a list from the list", () => {
    const data = sent(["tags[0]", "a"], ["tags[2]", ""]);
    const issues = [
      { message: "Too few", path: ["tags"] },
      { message: "Empty", path: ["tags", 1] },
    ];
    expect(errorsFromIssues(issues, { data, fields: ["tags[]"] })).toEqual({
      errors: { "tags[2]": "Empty" },
      rest: ["Too few"],
    });
    expect(errorsFromIssues(issues, { data, fields: ["tags", "tags[]"] }).errors).toEqual({
      tags: "Too few",
      "tags[2]": "Empty",
    });
  });
});
