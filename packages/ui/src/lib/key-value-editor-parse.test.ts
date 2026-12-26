import { describe, expect, it } from "vitest";
import { parseEnv, parseHeaders } from "./key-value-editor-parse.js";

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

  it("counts what it can't read", () => {
    expect(parseEnv("hello\n=1\n# comment\n\nA=1\ntwo words=2")).toEqual({
      pairs: [{ key: "A", value: "1" }],
      skipped: 3,
    });
    expect(parseEnv("")).toEqual({ pairs: [], skipped: 0 });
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
