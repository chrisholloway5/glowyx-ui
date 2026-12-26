import { describe, expect, it, vi } from "vitest";
import {
  type CheckOptions,
  checkInSlices,
  checkRows,
  convertValue,
  findFormats,
  type ImportField,
  matchColumns,
} from "./column-match.js";
import { parseCsv } from "./table-file.js";

const text = (id: string, label: string, rest: Partial<ImportField> = {}): ImportField => ({
  id,
  label,
  kind: "text",
  ...rest,
});
const email = text("email", "Email", { kind: "email" });
const born = text("born", "Date of birth", { kind: "date", aliases: ["Birthday"] });
const fee = text("fee", "Fee", { kind: "money" });
const boat = text("boat", "Boat class", {
  kind: "choice",
  options: [
    { value: "1x", label: "Single", aliases: ["Skiff"] },
    { value: "2x", label: "Double" },
  ],
});
const today = "2026-12-24";

/** One column for one field. */
const column = (field: ImportField, cells: string[], options: CheckOptions = {}) =>
  checkRows(
    cells.map((cell) => [cell]),
    [{ fieldId: field.id, column: 0 }],
    [field],
    { today, ...options },
  );
const values = (field: ImportField, cells: string[], options: CheckOptions = {}) =>
  column(field, cells, options).records.map((record) => record.values[field.id]);
const matches = (headers: string[], fields: ImportField[], rows: string[][] = []) =>
  matchColumns(headers, rows, fields).map(({ column, sure, suggestion }) => [
    column ?? suggestion ?? null,
    sure,
  ]);

describe("matchColumns", () => {
  it("knows a name without its case, accents, spaces and punctuation, and an alias", () => {
    const fields = [
      { ...email, aliases: ["E-mail address"] },
      text("street", "Straße"),
      text("first", "First name"),
      text("city", "Orașul", { aliases: ["Town"] }),
    ];
    expect(matches(["town", "FIRST_NAME", "E-Mail Address", "STRASSE"], fields)).toEqual([
      [2, "exact"],
      [3, "exact"],
      [1, "exact"],
      [0, "exact"],
    ]);
  });

  it("finds a name inside a longer heading, unless the values say otherwise", () => {
    expect(matches(["Customer e-mail"], [email])).toEqual([[0, "likely"]]);
    expect(matches(["customerEmail"], [email], [["a@example.com"]])).toEqual([[0, "likely"]]);
    expect(matches(["Email opt-in"], [email], [["yes"], ["no"]])).toEqual([[null, "none"]]);
  });

  it("knows a column of addresses and one of choices by their values", () => {
    const rows = [
      ["ada@example.com", "Skiff"],
      ["", "double"],
      ["bo@example.com", "Single"],
      ["none", ""],
    ];
    expect(matches(["Contact", "Type"], [email, boat], rows)).toEqual([
      [0, "likely"],
      [1, "likely"],
    ]);
  });

  it("leaves dates and amounts that only their values speak for to the person", () => {
    const found = matchColumns(["A"], [["24.12.2026"], ["01.02.2026"]], [born]);
    expect(found).toEqual([{ fieldId: "born", column: null, sure: "guess", suggestion: 0 }]);
  });

  it("never uses a column twice, and doesn't choose between equals", () => {
    const names = [text("first", "First name"), text("last", "Last name")];
    expect(matchColumns(["Name"], [], names).map((each) => each.column)).toEqual([null, null]);
    expect(matches(["Email", "Email"], [email])).toEqual([[0, "guess"]]);
    const two = [email, text("work", "Work email", { kind: "email" })];
    expect(matches(["Work email", "Email"], two)).toEqual([
      [1, "exact"],
      [0, "exact"],
    ]);
    expect(matches(["Work email"], two)).toEqual([
      [null, "none"],
      [0, "exact"],
    ]);
  });

  it("copes with no headings, no rows and headings without a letter", () => {
    expect(matches([], [email])).toEqual([[null, "none"]]);
    expect(matches(["", "#"], [text("a", "–")])).toEqual([[null, "none"]]);
    expect(matches([], [email], [["x", "a@example.com"]])).toEqual([[1, "likely"]]);
  });

  it("is done at once with a letter in the place of a heading, and finds a name at its end", () => {
    const letter = `${"The boat came back on time. ".repeat(300)}Yours, e-mail`;
    const began = performance.now();
    expect(matches([letter, "Fee"], [email, fee])).toEqual([
      [0, "likely"],
      [1, "exact"],
    ]);
    expect(performance.now() - began).toBeLessThan(1000);
  });
});

describe("dates", () => {
  it.each(["1", "24.12.2026 10:30"])(
    "are read at once with a long row of spaces behind %s",
    (day) => {
      const began = performance.now();
      expect(values(born, [`${day}${" ".repeat(100_000)}a`])).toEqual([null]);
      expect(performance.now() - began).toBeLessThan(1000);
    },
  );

  it("reads a whole column day first because of one 25/04", () => {
    expect(values(born, ["03/04/2026", "25/04/2026", "1/2/2026"])).toEqual([
      "2026-04-03",
      "2026-04-25",
      "2026-02-01",
    ]);
    expect(values(born, ["03/04/2026", "04/25/2026"])).toEqual(["2026-03-04", "2026-04-25"]);
  });

  it("reports an ambiguous column and guesses nothing", () => {
    const { records, problems, formats } = column(born, ["03/03/2026", "03/04/2026"]);
    expect(records.map((record) => record.values.born)).toEqual(["2026-03-03", null]);
    expect(problems).toEqual([
      {
        row: 3,
        fieldId: "born",
        text: "03/04/2026",
        message: "03/04/2026 can be read as 2026-04-03 or 2026-03-04",
        reason: "ambiguous",
        level: "stop",
      },
    ]);
    expect(formats).toEqual([
      {
        fieldId: "born",
        ambiguous: true,
        sample: "03/04/2026",
        choices: [
          { format: "dmy", value: "2026-04-03" },
          { format: "mdy", value: "2026-03-04" },
        ],
      },
    ]);
  });

  it("takes the answer, for all columns or for one", () => {
    expect(values(born, ["03/04/2026"], { dayOrder: "mdy" })).toEqual(["2026-03-04"]);
    const formats = { born: { dayOrder: "dmy" } } as const;
    expect(values(born, ["03/04/2026"], { dayOrder: "mdy", formats })).toEqual(["2026-04-03"]);
    // What the column shows counts more than the answer for all.
    expect(values(born, ["25/04/2026"], { dayOrder: "mdy" })).toEqual(["2026-04-25"]);
  });

  it("asks when a column holds both orders", () => {
    const { formats, problems } = column(born, ["25/04/2026", "04/25/2026", "03/04/2026"]);
    expect(formats[0]?.ambiguous).toBe(true);
    expect(problems.map(({ row }) => row)).toEqual([4]);
    // Each of these can be read in one way only.
    const clear = column(born, ["25/04/2026", "04/25/2026"]);
    expect(clear.formats[0]?.ambiguous).toBe(false);
    expect(clear.problems).toEqual([]);
  });

  it("isn't unsure where every reading is the same day", () => {
    expect(column(born, ["03/03/2026"]).formats[0]?.ambiguous).toBe(false);
  });

  it("reads other ways to write a day", () => {
    const cells = {
      "2026-12-24": "2026-12-24",
      "2026/2/4": "2026-02-04",
      "20261224": "2026-12-24",
      "2026-12-24T23:30:00Z": "2026-12-24",
      "24.12.2026 08:15": "2026-12-24",
      "24. 12. 2026.": "2026-12-24",
      "24 Dec 2026": "2026-12-24",
      "December 24, 2026": "2026-12-24",
      "24-Dec-85": "1985-12-24",
      "24.12.45": "2045-12-24",
      "24.12.46": "1946-12-24",
    };
    for (const [cell, day] of Object.entries(cells)) {
      expect(convertValue(cell, born, { today, dayOrder: "dmy" }), cell).toEqual({ value: day });
    }
    expect(convertValue("24. Dezember 2026", born, { today, locale: "de" }).value).toBe(today);
  });

  it("makes no day of what is none", () => {
    for (const cell of ["31/02/2026", "24 Dec", "soon", "12/2026", "46014", "24/12/026", "1.2"]) {
      expect(convertValue(cell, born, { today, dayOrder: "dmy" }), cell).toEqual({
        problem: `${cell} is not a date`,
        reason: "format",
      });
    }
  });
});

describe("numbers", () => {
  it("reads 1.250,00 with a decimal comma as 1250", () => {
    expect(convertValue("1.250,00", fee, { decimal: "," })).toEqual({ value: 1250 });
    expect(convertValue("1.250,00", fee, { decimal: "." }).reason).toBe("format");
  });

  it("finds the decimal sign from the whole column", () => {
    expect(values(fee, ["1.250", "12,50", "-3"])).toEqual([1250, 12.5, -3]);
    expect(values(fee, ["1,250", "12.50"])).toEqual([1250, 12.5]);
    expect(values(fee, ["0,250", "1.250"])).toEqual([0.25, 1250]);
    const { formats, records } = column(fee, ["7", "1.250"]);
    expect(formats[0]).toMatchObject({ ambiguous: true, sample: "1.250" });
    expect(records.map((record) => record.values.fee)).toEqual([7, null]);
  });

  it("takes signs, spaces, apostrophes and currencies", () => {
    const cells = {
      "€ 1.250,50": 1250.5,
      "1 250,50 €": 1250.5,
      "CHF 1'250": 1250,
      "(12,50)": -12.5,
      "12,50-": -12.5,
      "5,-": 5,
      ",5": 0.5,
      "Fr.5": 5,
      "007": 7,
      "12,34,567": undefined,
    };
    for (const [cell, value] of Object.entries(cells)) {
      expect(convertValue(cell, fee, { decimal: "," }).value, cell).toBe(value);
    }
    expect(convertValue("12,34,567.5", fee, { decimal: "." }).value).toBe(1234567.5);
  });

  it("refuses what isn't a number, or is too long to be exact", () => {
    expect(convertValue("twelve", fee).problem).toBe("twelve is not a number");
    expect(convertValue("12345678901234567", fee).reason).toBe("digits");
  });
});

describe("numbers from programs", () => {
  it("takes a long fraction that a number can hold", () => {
    for (const cell of ["0.30000000000000004", "-13.404953999999975"]) {
      expect(convertValue(cell, fee, { decimal: "." }), cell).toEqual({ value: Number(cell) });
    }
    expect(convertValue("0.1234567890123456789", fee, { decimal: "." }).reason).toBe("digits");
  });
});

describe("convertValue", () => {
  it("keeps the zeros of a text", () => {
    expect(convertValue(" 00420 ", text("zip", "Postcode"))).toEqual({ value: "00420" });
  });

  it("says that an empty cell is missing, and never zero", () => {
    expect(convertValue(" ", fee)).toEqual({ value: null });
    expect(convertValue("", { ...fee, required: true })).toEqual({
      problem: "Fee is missing",
      reason: "missing",
    });
  });

  it("finds a choice by its value, its label and its aliases", () => {
    expect(["1x", "SINGLE", " skiff"].map((cell) => convertValue(cell, boat).value)).toEqual([
      "1x",
      "1x",
      "1x",
    ]);
    expect(convertValue("Eight", boat).problem).toBe("Eight is not one of: Single, Double");
    const languages = {
      ...boat,
      options: ["C", "C++", "C#"].map((name) => ({ value: name, label: name })),
    };
    expect(convertValue("c++", languages).value).toBe("C++");
    expect(convertValue("c ♯", languages).reason).toBe("choice");
  });

  it("reads yes and no", () => {
    const paid = text("paid", "Paid", {
      kind: "yes-no",
      options: [{ value: "yes", label: "Paid" }],
    });
    expect(
      ["Y", "true", "1", "x", "Sí", "✓", "paid"].map((c) => convertValue(c, paid).value),
    ).toEqual(Array(7).fill(true));
    expect(["no", "0", "FALSE", "Nein"].map((c) => convertValue(c, paid).value)).toEqual(
      Array(4).fill(false),
    );
    expect(convertValue("perhaps", paid).problem).toBe("perhaps is neither yes nor no");
  });

  it("checks an address, and shortens a long text in its message", () => {
    expect(convertValue("ada@example.com", email).value).toBe("ada@example.com");
    expect(convertValue("ada.example.com", email).problem).toBe(
      "ada.example.com is not an e-mail address",
    );
    expect(convertValue("a".repeat(500), email).problem?.length).toBeLessThan(100);
  });

  it("speaks the app's language", () => {
    const labels = { date: (cell: string) => `${cell} ist kein Datum` };
    expect(convertValue("bald", born, { labels }).problem).toBe("bald ist kein Datum");
  });
});

describe("checkRows", () => {
  const name = text("name", "Name", { required: true });
  const fields = [name, { ...email, unique: true }];

  it("numbers rows as the spreadsheet does, and leaves out empty ones", () => {
    const [headers = [], ...rows] = parseCsv("Name,Email\r\nAda,ada@example.com\r\n,\r\n,bo\r\n");
    const { records, problems } = checkRows(rows, matchColumns(headers, rows, fields), fields);
    expect(records.map(({ row }) => row)).toEqual([2, 4]);
    expect(problems.map(({ row, message }) => [row, message])).toEqual([
      [4, "Name is missing"],
      [4, "bo is not an e-mail address"],
    ]);
  });

  it("finds doubles in the file, and warns of what the app has", () => {
    const { problems } = column(
      fields[1] as ImportField,
      ["a@example.com", "b@example.com", "A@example.com"],
      {
        known: { email: ["B@example.com"] },
      },
    );
    expect(problems.map(({ row, level, message }) => [row, level, message])).toEqual([
      [3, "warn", "b@example.com exists already"],
      [4, "stop", "A@example.com is in row 2 already"],
    ]);
  });

  it("says once that a needed field has no column", () => {
    const { problems, records } = checkRows([["x"], ["y"]], [], [name]);
    expect(problems).toMatchObject([{ row: 0, fieldId: "name", reason: "unmatched" }]);
    expect(records[0]).toEqual({ row: 2, values: { name: null } });
  });

  it("asks the app's own rule about values that are there", () => {
    const validate = vi.fn((value: unknown) =>
      String(value) > today ? "The birthday is in the future" : undefined,
    );
    const { problems } = column({ ...born, validate }, ["2027-01-01", "", "soon", "2001-01-01"]);
    expect(problems.map(({ row, reason }) => [row, reason])).toEqual([
      [2, "rule"],
      [4, "format"],
    ]);
    expect(validate).toHaveBeenCalledTimes(2);
  });

  it("takes rows of different lengths", () => {
    const { records } = checkRows(
      [[], ["Ada"], ["Bo", "bo@example.com", "more"]],
      matchColumns(["Name", "Email"], [], fields),
      fields,
    );
    expect(records.map((record) => record.values.email)).toEqual([null, "bo@example.com"]);
  });

  it("tells the formats before a check", () => {
    const found = findFormats([["25/04/2026", "x"]], [{ fieldId: "born", column: 0 }], [born, fee]);
    expect(found).toEqual([{ fieldId: "born", dayOrder: "dmy", ambiguous: false }]);
  });
});

describe("checkInSlices", () => {
  const fields = [{ ...email, unique: true }, born];
  const matching = [
    { fieldId: "email", column: 0 },
    { fieldId: "born", column: 1 },
  ];
  const rows = Array.from({ length: 3000 }, (_, i) => [
    `${i === 2900 ? 3 : i}@example.com`,
    i === 2999 ? "25/04/2026" : "03/04/2026",
  ]);

  it("finds what checkRows finds, a double in two slices too, and gives the page its turns", async () => {
    // Each look at the clock is 20 ms later, so that every slice ends in a turn.
    let now = 0;
    const clock = vi.spyOn(performance, "now").mockImplementation(() => (now += 20));
    const shares: number[] = [];
    const result = await checkInSlices(rows, matching, fields, {
      today,
      onProgress: (share) => shares.push(share),
    });
    clock.mockRestore();
    expect(result).toEqual(checkRows(rows, matching, fields, { today }));
    expect(result.problems.map(({ row, message }) => [row, message])).toEqual([
      [2902, "3@example.com is in row 5 already"],
    ]);
    expect(shares.length).toBeGreaterThan(20);
    expect(shares).toEqual([...shares].sort((a, b) => a - b));
    expect(shares.at(-1)).toBe(1);
  });

  it("gives turns too while it looks for a cell that shows the question", async () => {
    let now = 0;
    const clock = vi.spyOn(performance, "now").mockImplementation(() => (now += 20));
    const onProgress = vi.fn();
    const same = Array.from({ length: 1000 }, () => ["", "03/03/2026"]);
    await checkInSlices(same, matching, [born], { onProgress });
    clock.mockRestore();
    // Ten for each of the three times that it goes through the rows, and the last.
    expect(onProgress).toHaveBeenCalledTimes(31);
  });

  it("stops when it is told to", async () => {
    let now = 0;
    const clock = vi.spyOn(performance, "now").mockImplementation(() => (now += 20));
    const stop = new AbortController();
    const onProgress = vi.fn(() => stop.abort());
    await expect(
      checkInSlices(rows, matching, fields, { onProgress, signal: stop.signal }),
    ).rejects.toThrow(/abort/i);
    clock.mockRestore();
    expect(onProgress).toHaveBeenCalledTimes(1);
  });
});
