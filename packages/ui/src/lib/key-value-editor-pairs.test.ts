import { describe, expect, it } from "vitest";
import {
  mergePairs,
  type PairRow,
  parseEnv,
  parseHeaders,
  wrongNames,
} from "./key-value-editor-pairs.js";

const rowsOf = ({ pairs }: ReturnType<typeof parseEnv>) =>
  pairs.map(({ key, value }): [string, string] => [key, value]);

describe("parseEnv", () => {
  it.each<[string, string, [string, string][]]>([
    ["one line", "PORT=3000", [["PORT", "3000"]]],
    [
      "comments, empty lines and spaces",
      "# The server\n\n  PORT = 3000  \n#OLD=1\nHOST=0.0.0.0\n",
      [
        ["PORT", "3000"],
        ["HOST", "0.0.0.0"],
      ],
    ],
    [
      "export",
      "export PORT=3000\nexport\tHOST=a",
      [
        ["PORT", "3000"],
        ["HOST", "a"],
      ],
    ],
    ["a name that begins with export", "exported=1", [["exported", "1"]]],
    [
      "= in the value",
      "URL=https://example.com/?a=1&b=2==",
      [["URL", "https://example.com/?a=1&b=2=="]],
    ],
    [
      "no value",
      "EMPTY=\nNEXT=1",
      [
        ["EMPTY", ""],
        ["NEXT", "1"],
      ],
    ],
    ["double quotes", 'A=" two words "', [["A", " two words "]]],
    ["single quotes, where nothing is replaced", "A='x\\ny $HOME'", [["A", "x\\ny $HOME"]]],
    ["backticks", 'A=`it\'s "so"`', [["A", 'it\'s "so"']]],
    ["what a backslash means", 'A="a\\nb \\"c\\" \\\\ \\$d \\t"', [["A", 'a\nb "c" \\ $d \\t']]],
    [
      "several lines",
      'KEY="-----BEGIN KEY-----\nabc=\n# no comment\n-----END KEY-----"\nB=2',
      [
        ["KEY", "-----BEGIN KEY-----\nabc=\n# no comment\n-----END KEY-----"],
        ["B", "2"],
      ],
    ],
    [
      "a comment behind a value",
      'A=1 # one\nB="2" # two\nC= # none',
      [
        ["A", "1"],
        ["B", "2"],
        ["C", ""],
      ],
    ],
    [
      "# in a value",
      "COLOR=#fff\nPASSWORD=a#b",
      [
        ["COLOR", "#fff"],
        ["PASSWORD", "a#b"],
      ],
    ],
    [
      "a quote that never ends",
      "A=\"open\nB=it's",
      [
        ["A", '"open'],
        ["B", "it's"],
      ],
    ],
    ["quotes with more behind them", 'A="a" b', [["A", '"a" b']]],
    [
      "Windows and old Mac line ends",
      "\uFEFFA=1\r\nB=2\rC=3",
      [
        ["A", "1"],
        ["B", "2"],
        ["C", "3"],
      ],
    ],
    [
      "labels",
      "app.example.com/name=web\nteam-a=ärger",
      [
        ["app.example.com/name", "web"],
        ["team-a", "ärger"],
      ],
    ],
    [
      "a name twice, the last value counts",
      "A=1\nB=2\nA=3",
      [
        ["A", "3"],
        ["B", "2"],
      ],
    ],
  ])("reads %s", (_, text, pairs) => {
    const parsed = parseEnv(text);
    expect(rowsOf(parsed)).toEqual(pairs);
    expect(parsed.skipped).toBe(0);
  });

  it("keeps a name that is written twice where names may repeat", () => {
    expect(rowsOf(parseEnv("tag=a\ntag=b", true))).toEqual([
      ["tag", "a"],
      ["tag", "b"],
    ]);
    expect(rowsOf(parseHeaders("Accept: a\naccept: b", true))).toEqual([
      ["Accept", "a"],
      ["accept", "b"],
    ]);
  });

  it("counts what it can't read", () => {
    expect(parseEnv("hello\n=1\n# comment\n\nA=1\ntwo words=2")).toEqual({
      pairs: [{ key: "A", value: "1" }],
      skipped: 3,
    });
    expect(parseEnv("")).toEqual({ pairs: [], skipped: 0 });
    expect(parseEnv("https://example.com/?a=1")).toEqual({ pairs: [], skipped: 1 });
  });

  it("is quick with a long file that has an open quote on every line", () => {
    const text = Array.from({ length: 3000 }, (_, at) => `A${at}="x`).join("\n");
    expect(parseEnv(text).pairs).toHaveLength(3000);
  });
});

describe("parseHeaders", () => {
  it.each<[string, string, [string, string][]]>([
    [
      "a block",
      "Accept: text/html\nX-Trace-Id:42\r\n\nEmpty:",
      [
        ["Accept", "text/html"],
        ["X-Trace-Id", "42"],
        ["Empty", ""],
      ],
    ],
    [
      "a colon in the value",
      "Origin: https://example.com:8080",
      [["Origin", "https://example.com:8080"]],
    ],
    [
      "a value that goes on",
      "Accept: text/html,\n  text/plain\nA: 1",
      [
        ["Accept", "text/html, text/plain"],
        ["A", "1"],
      ],
    ],
    [
      "a block that stands further in",
      "    Accept: text/html,\n      text/plain\n    A: 1\n    B: 2",
      [
        ["Accept", "text/html, text/plain"],
        ["A", "1"],
        ["B", "2"],
      ],
    ],
    ["a name twice, whatever its capitals", "accept: a\nAccept: b", [["accept", "b"]]],
  ])("reads %s", (_, text, pairs) => {
    expect(rowsOf(parseHeaders(text))).toEqual(pairs);
  });

  it("counts what is no header", () => {
    expect(parseHeaders("GET / HTTP/1.1\nHost: example.com\n:authority: example.com")).toEqual({
      pairs: [{ key: "Host", value: "example.com" }],
      skipped: 2,
    });
  });
});

const row = (id: string, key: string, value = "", more: Partial<PairRow> = {}): PairRow => ({
  id,
  key,
  value,
  ...more,
});

describe("mergePairs", () => {
  const rows = [row("a", "PORT", "1"), row("b", "KEY", "", { locked: true, secret: true })];
  const ids = () => {
    let count = 0;
    return () => {
      count += 1;
      return `new-${count}`;
    };
  };
  const options = { isHeader: false, room: 10, empty: "draft" };

  it("gives a name that is there its new value, and puts the others where they were pasted", () => {
    const pairs = [
      { key: "HOST", value: "x" },
      { key: "KEY", value: "k" },
      { key: "A", value: "1" },
    ];
    const merged = mergePairs(rows, 2, pairs, { ...options, newId: ids() });
    expect(merged.rows).toEqual([
      rows[0],
      row("b", "KEY", "k", { secret: true, locked: false }),
      row("draft", "HOST", "x"),
      row("new-1", "A", "1"),
    ]);
    expect([...merged.added]).toEqual(["draft", "new-1"]);
    expect(merged.changed).toEqual([rows[1]]);
  });

  it("takes the place of an empty row, and leaves one alone that has the same value", () => {
    const all = [row("a", "PORT", "1"), row("draft", ""), row("c", "C", "3")];
    const pairs = [
      { key: "PORT", value: "1" },
      { key: "B", value: "2" },
    ];
    const merged = mergePairs(all, 1, pairs, { ...options, newId: ids() });
    expect(merged.rows).toEqual([all[0], row("draft", "B", "2"), all[2]]);
    expect(merged.changed).toEqual([]);
  });

  it("keeps an empty row when nothing new comes", () => {
    const all = [row("a", "PORT", "1"), row("draft", "")];
    const merged = mergePairs(all, 1, [{ key: "PORT", value: "2" }], { ...options, newId: ids() });
    expect(merged.rows).toEqual([row("a", "PORT", "2", { locked: false }), all[1]]);
  });

  it("takes no more than there is room for", () => {
    const pairs = ["A", "B", "C"].map((key) => ({ key, value: "" }));
    const merged = mergePairs(rows, 2, pairs, { ...options, room: 1, newId: ids() });
    expect(merged.rows).toHaveLength(3);
    expect(merged.over).toBe(2);
  });

  it("knows a header whatever its capitals", () => {
    const all = [row("a", "Accept", "x")];
    const pairs = [{ key: "accept", value: "y" }];
    const merged = mergePairs(all, 1, pairs, { ...options, isHeader: true, newId: ids() });
    expect(merged.rows).toEqual([row("a", "Accept", "y", { locked: false })]);
  });
});

describe("mergePairs where names may repeat or are switched off", () => {
  const options = { isHeader: false, room: 9, empty: undefined };

  it("adds every pair and changes none", () => {
    const merged = mergePairs([row("a", "tag", "1")], 1, [{ key: "tag", value: "2" }], {
      ...options,
      repeats: true,
      newId: () => "new",
    });
    expect(merged.rows).toEqual([row("a", "tag", "1"), row("new", "tag", "2")]);
    expect(merged.changed).toEqual([]);
  });

  it("switches a pair on again that is pasted, also with the value it has", () => {
    const off = row("a", "Accept", "text/html", { off: true });
    const merged = mergePairs([off], 1, [{ key: "Accept", value: "text/html" }], {
      ...options,
      newId: () => "new",
    });
    expect(merged.rows).toEqual([{ ...off, off: false, locked: false }]);
    expect(merged.changed).toEqual([off]);
  });

  it("changes the one in use where the same name is also there switched off", () => {
    const off = row("a", "HOST", "old", { off: true });
    const used = row("b", "HOST", "new");
    const merged = mergePairs([off, used], 2, [{ key: "HOST", value: "newer" }], {
      ...options,
      newId: () => "new",
    });
    expect(merged.rows).toEqual([off, { ...used, value: "newer", locked: false }]);
    expect(merged.changed).toEqual([used]);
  });
});

describe("wrongNames", () => {
  it("leaves alone what is switched off, and names that may repeat", () => {
    const all = [row("a", "PORT", "1"), row("b", "PORT", "2"), row("c", "", "3", { off: true })];
    expect([...wrongNames(all, { ...words, isHeader: false, repeats: true })]).toEqual([]);
    const [first, second] = all as [PairRow, PairRow, PairRow];
    expect([
      ...wrongNames([first, { ...second, off: true }], { ...words, isHeader: false }),
    ]).toEqual([]);
  });

  const words = { missing: "Enter a name", twice: (key: string) => `${key} is there twice` };
  const rows = [
    row("a", "PORT", "1"),
    row("b", " PORT ", "2"),
    row("c", "", "3"),
    row("d", ""),
    row("e", "port", "4"),
    row("f", "", "", { locked: true }),
  ];

  it("marks both of two, and a value without a name, but no empty row", () => {
    expect([...wrongNames(rows, { ...words, isHeader: false })]).toEqual([
      ["a", "PORT is there twice"],
      ["b", "PORT is there twice"],
      ["c", "Enter a name"],
      ["f", "Enter a name"],
    ]);
    expect(wrongNames(rows, { ...words, isHeader: true }).get("e")).toBe("port is there twice");
  });

  it("waits for the row that somebody is writing in", () => {
    expect([...wrongNames(rows, { ...words, isHeader: false, skip: "b" }).keys()]).toEqual([
      "c",
      "f",
    ]);
  });

  it("asks your own rule with the name as it is sent", () => {
    const validateKey = (key: string) => (key === "PORT" ? "Not PORT" : null);
    const wrong = wrongNames([row("a", " PORT"), row("b", "")], {
      ...words,
      isHeader: false,
      validateKey,
    });
    expect([...wrong]).toEqual([["a", "Not PORT"]]);
  });
});
