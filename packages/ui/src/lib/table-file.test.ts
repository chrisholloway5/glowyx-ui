import { afterEach, describe, expect, it, vi } from "vitest";
import {
  downloadText,
  parseCsv,
  parseTsv,
  type TableFileColumn,
  type TableFileValue,
  toCsv,
  toTsv,
} from "./table-file.js";

interface Order {
  customer: string;
  total: number;
}

const columns: TableFileColumn<Order>[] = [
  { label: "Customer", value: (order) => order.customer },
  { label: "Total", value: (order) => order.total },
];

/** One value alone in a file: what is written for it, without the line's end. */
const written = (value: TableFileValue, options: Parameters<typeof toCsv>[2] = {}) =>
  toCsv([value], [{ label: "Value", value: (v) => v }], { bom: false, header: false, ...options })
    // Only the last line's end: a value may hold line breaks of its own.
    .replace(/\r\n$/, "");

describe("toCsv", () => {
  it("writes a line of labels, then a line for each row, for a spreadsheet", () => {
    expect(toCsv([{ customer: "Zoë Lund", total: 12.5 }], columns)).toBe(
      "\ufeffCustomer,Total\r\nZoë Lund,12.5\r\n",
    );
  });

  it("gives the labels alone for an empty table", () => {
    expect(toCsv([], columns, { bom: false })).toBe("Customer,Total\r\n");
    expect(toCsv([], columns, { bom: false, header: false })).toBe("");
  });

  it("writes nothing for a table without columns", () => {
    expect(toCsv([{ customer: "Ada", total: 1 }], [], { bom: false })).toBe("");
  });

  it.each([
    ["the separator", "Oslo, Norway", '"Oslo, Norway"'],
    ["a quote", 'a 5" pipe', '"a 5"" pipe"'],
    ["a line feed", "one\ntwo", '"one\ntwo"'],
    ["a carriage return", "one\rtwo", '"one\rtwo"'],
    ["a space at its end, which some readers cut off", "Oslo ", '"Oslo "'],
  ])("puts quotes around a field with %s", (_, value, expected) => {
    expect(written(value)).toBe(expected);
  });

  it("puts quotes around the other separators too, so that a reader finds the right one", () => {
    expect(written("a;b")).toBe('"a;b"');
    expect(written("a,b", { separator: ";" })).toBe('"a,b"');
  });

  it("writes a decimal comma where it is asked for", () => {
    expect(written(-1234.5, { separator: ";", decimal: "," })).toBe('"-1234,5"');
    expect(written(1.5, { decimal: "," })).toBe('"1,5"');
    expect(written("v1.5", { separator: ";", decimal: "," })).toBe("v1.5");
  });

  it.each([
    "=1+1",
    "+cmd|' /C calc'!A0",
    "-2+3",
    "@SUM(A1)",
    "\t=1+1",
    "\r=1+1",
    "\n=1+1",
    "＝1+1",
  ])("makes the text %j harmless", (text) => {
    const [[field] = []] = parseCsv(written(text));
    expect(field).toBe(`'${text}`);
    expect(parseCsv(written(text, { formulas: "keep" }))).toEqual([[text]]);
  });

  it("sees a formula behind a byte order mark, which is dropped at the start of a file", () => {
    const columns = [{ value: () => "\ufeff=1+1" }];
    const expected = "'\ufeff=1+1\r\n";
    expect(toCsv([0], columns, { header: false, bom: false })).toBe(expected);
    expect(toTsv([0], columns, { header: false })).toBe(expected);
  });

  it("leaves a number behind a byte order mark a number", () => {
    const columns = [{ value: () => "\ufeff-12.50" }];
    expect(toTsv([0], columns, { header: false })).not.toContain("'");
    expect(toCsv([0], columns, { header: false, bom: false })).not.toContain("'");
  });

  it("makes a label harmless too", () => {
    expect(toCsv([], [{ label: "=A1", value: () => 1 }], { bom: false })).toBe("'=A1\r\n");
  });

  it.each([
    [-5, "-5"],
    ["-5", "-5"],
    ["-12.50", "-12.50"],
    ["+4%", "+4%"],
  ])("leaves the number %j alone", (value, expected) => {
    expect(written(value)).toBe(expected);
  });

  it("leaves a sign alone, which is no formula: a dash often stands for nothing", () => {
    for (const sign of ["-", "+", "=", "@"]) expect(written(sign)).toBe(sign);
  });

  it("doesn't take a sum for a number", () => {
    expect(written("-5-3")).toBe("'-5-3");
    expect(written("+1.5*2")).toBe("'+1.5*2");
  });

  it("writes yes and no as true and false", () => {
    expect([written(true), written(false)]).toEqual(["true", "false"]);
  });

  it("leaves a field empty for what is missing or is no number", () => {
    // Alone on its line an empty field needs quotes, or the row would be an empty line.
    for (const value of [null, undefined, Number.NaN, Number.POSITIVE_INFINITY, new Date("no")]) {
      expect(written(value)).toBe('""');
    }
    expect(
      toCsv(
        [null],
        [
          { label: "A", value: () => null },
          { label: "B", value: () => "" },
        ],
        { bom: false, header: false },
      ),
    ).toBe(",\r\n");
  });

  it("writes dates in the reader's time zone, and a day without a time as the day alone", () => {
    expect(written(new Date(2026, 1, 3))).toBe("2026-02-03");
    expect(written(new Date(2026, 1, 3, 9, 5))).toBe("2026-02-03 09:05:00");
    expect(written(new Date(2026, 1, 3, 9, 5, 7, 40))).toBe("2026-02-03 09:05:07.040");
  });

  it("takes a table's own columns: their label, or else their heading, or else their id", () => {
    const own = [
      { id: "name", header: { type: "b" }, label: "Name", value: () => "Ada" },
      { id: "city", header: "City", value: () => "Oslo" },
      { id: "plan", header: { type: "i" }, value: () => "Pro" },
      { id: "actions", header: "Actions" },
    ];
    expect(toCsv([{}], own, { bom: false })).toBe("Name,City,plan\r\nAda,Oslo,Pro\r\n");
  });
});

describe("parseCsv", () => {
  it("reads quotes, doubled quotes, separators and line breaks inside quotes", () => {
    expect(parseCsv('a,"b, c"\r\n"say ""hi""","one\r\ntwo"\r\n')).toEqual([
      ["a", "b, c"],
      ['say "hi"', "one\r\ntwo"],
    ]);
  });

  it.each(["\r\n", "\n", "\r"])("ends a line at %j", (end) => {
    expect(parseCsv(`a,b${end}1,2`)).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("reads a missing last field, and leaves short rows short", () => {
    expect(parseCsv("a,b\n1,\n2")).toEqual([["a", "b"], ["1", ""], ["2"]]);
  });

  it("leaves out empty lines at the end, and keeps those between rows", () => {
    expect(parseCsv("a\n\nb\n\n\n")).toEqual([["a"], [""], ["b"]]);
    expect(parseCsv("")).toEqual([]);
    expect(parseCsv("\ufeff\r\n")).toEqual([]);
  });

  it("takes off the byte order mark", () => {
    expect(parseCsv("\ufeffName\nZoë")).toEqual([["Name"], ["Zoë"]]);
    expect(parseCsv('\ufeff"Name"\n')).toEqual([["Name"]]);
  });

  it.each([
    ["commas", "Name,Note\nAda,a; b\nBo,c"],
    ["semicolons", "Name;Price\nAda;1,50\nBo;12,00"],
    ["tabs", "Name\tNote\nAda\ta, b\nBo\tc; d"],
    ["bars", "Name|City\nAda|Oslo, Norway"],
  ])("finds out that a file is split by %s", (_, text) => {
    expect(parseCsv(text).map((row) => row.length)).toEqual(text.split("\n").map(() => 2));
  });

  it("finds the separator past those inside quotes", () => {
    expect(parseCsv('"a;b;c",d\n"e;f;g",h')).toEqual([
      ["a;b;c", "d"],
      ["e;f;g", "h"],
    ]);
  });

  it("doesn't take a sign inside quotes for the separator", () => {
    expect(parseCsv('a,"b;c"\nd,"e;f"')).toEqual([
      ["a", "b;c"],
      ["d", "e;f"],
    ]);
  });

  it("takes the separator that a first line names, and leaves that line out", () => {
    expect(parseCsv("sep=;\r\na,b;c\r\n")).toEqual([["a,b", "c"]]);
  });

  it("uses the separator it is given", () => {
    expect(parseCsv("a;b,c", { separator: "," })).toEqual([["a;b", "c"]]);
  });

  it("reads a quote that nobody closed as a quote, and not the rest of the file as one field", () => {
    expect(parseCsv('5" pipe,1\n"half,2\n"big" one,3\n')).toEqual([
      ['5" pipe', "1"],
      ['"half', "2"],
      ['"big" one', "3"],
    ]);
  });

  it("reads a long file with an open quote in each row in good time", () => {
    const rows = parseCsv('"a,""b\n'.repeat(50_000));
    expect(rows).toHaveLength(50_000);
    expect(rows.at(-1)).toEqual(['"a', '""b']);
  });
});

describe("a round trip", () => {
  // Seeded, so that a failure can be repeated.
  let seed = 20_261_224;
  const next = (below: number) => {
    seed = (seed * 48_271) % 2_147_483_647;
    return seed % below;
  };
  const signs = ["a", "é", "✨", '"', ",", ";", "\t", "|", "\n", "\r", "\r\n", " ", "=", "'", "0"];
  const tables = Array.from({ length: 400 }, () => {
    const width = 1 + next(4);
    return Array.from({ length: 1 + next(5) }, () =>
      Array.from({ length: width }, () =>
        Array.from({ length: next(5) }, () => signs[next(signs.length)]).join(""),
      ),
    );
  });
  const columnsOf = (table: string[][]) =>
    (table[0] ?? []).map((_, i) => ({ label: `${i}`, value: (row: string[]) => row[i] }));

  it.each([",", ";", "\t", "|"] as const)("gives back every text through %j", (separator) => {
    for (const table of tables) {
      const text = toCsv(table, columnsOf(table), { separator, header: false, formulas: "keep" });
      expect(parseCsv(text, { separator })).toEqual(table);
      expect(parseCsv(text)).toEqual(table);
    }
  });

  it("gives back every text through the clipboard's form", () => {
    for (const table of tables) {
      const text = toTsv(table, columnsOf(table), { header: false, formulas: "keep" });
      expect(parseTsv(text)).toEqual(table);
    }
  });
});

describe("a byte order mark at the start of the first field", () => {
  it.each(["\ufeffa", '\ufeff"', "\ufeff"])("is not taken for the file's own in %j", (text) => {
    const table = [[text, 'b"']];
    const columns = [0, 1].map((i) => ({ value: (row: string[]) => row[i] }));
    expect(parseCsv(toCsv(table, columns, { header: false, bom: false }))).toEqual(table);
    expect(parseTsv(toTsv(table, columns, { header: false }))).toEqual(table);
  });
});

describe("toTsv", () => {
  it("writes tabs between fields, and no byte order mark", () => {
    expect(toTsv([{ customer: "Lund, Zoë", total: 3 }], columns)).toBe(
      "Customer\tTotal\r\nLund, Zoë\t3\r\n",
    );
  });

  it("puts quotes only where a spreadsheet does", () => {
    const one = (value: string) => toTsv([value], [{ value: (v) => v }], { header: false });
    expect(one('a 5" pipe')).toBe('a 5" pipe\r\n');
    expect(one("a\tb")).toBe('"a\tb"\r\n');
    expect(one('a "b"\nc')).toBe('"a ""b""\nc"\r\n');
    expect(one('"big" one')).toBe('"""big"" one"\r\n');
  });

  it("makes formulas harmless unless they are to stay", () => {
    const formula = [{ label: "Sum", value: () => "=A1" }];
    expect(toTsv([0], formula)).toBe("Sum\r\n'=A1\r\n");
    expect(toTsv([0], formula, { formulas: "keep" })).toBe("Sum\r\n=A1\r\n");
  });
});

describe("parseTsv", () => {
  it("keeps the empty cells at the end of what was copied", () => {
    expect(parseTsv("a\r\n\r\n\r\n")).toEqual([["a"], [""], [""]]);
    expect(parseTsv("a\t\r\n\t\r\n")).toEqual([
      ["a", ""],
      ["", ""],
    ]);
  });

  it("splits by tabs alone", () => {
    expect(parseTsv("1,5;2\tb")).toEqual([["1,5;2", "b"]]);
  });
});

describe("downloadText", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    Reflect.deleteProperty(URL, "createObjectURL");
    Reflect.deleteProperty(URL, "revokeObjectURL");
  });

  it("saves the text under its name, then gives its memory back", async () => {
    vi.useFakeTimers();
    const blobs: Blob[] = [];
    // jsdom has neither.
    URL.createObjectURL = (blob) => {
      blobs.push(blob as Blob);
      return "blob:orders";
    };
    const revoke = vi.fn<(url: string) => void>();
    URL.revokeObjectURL = revoke;
    const pressed: string[][] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      pressed.push([this.href, this.download, String(this.isConnected)]);
    });

    downloadText("Name\r\n", "orders.csv");

    expect(pressed).toEqual([["blob:orders", "orders.csv", "false"]]);
    expect(blobs.map((blob) => [blob.type, blob.size])).toEqual([["text/csv;charset=utf-8", 6]]);
    // Released at once, the file would come out empty in Safari.
    expect(revoke).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(revoke.mock.calls).toEqual([["blob:orders"]]);
  });
});
