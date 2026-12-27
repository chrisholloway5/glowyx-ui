// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { ExportDialog, type GetRowsOptions } from "./export-dialog";
import { orderOf } from "./export-dialog-choices";
import * as data from "./export-dialog-data";
import { decimalOf, sizeOf, textOf } from "./export-dialog-file";
// Fetched when somebody is about to open it. Here it is ready, or a busy computer would load it within a test's wait.
import "./export-dialog-panel";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

testSectionContract(ExportDialog, {
  // A button and a line, which belong to the table they stand over.
  landmark: "none",
  level: 0,
  optional: { summary: null },
  data,
  // In the dialog, which the tests below open.
  later: [
    data.text.title,
    ...data.scopes.map(({ label }) => label),
    ...data.columns.flatMap(({ label, locked }) => [label, locked ?? ""]),
    ...data.forms.map(({ name }) => name),
  ],
});

const row: data.Row = {
  number: "L-1",
  day: "2026-11-08",
  left: "2026-11-08T22:40:00Z",
  customer: "Åsen; Boats",
  volume: 3.25,
  slip: "003404341610940215",
  remark: "=1+1",
};
const pick = (...ids: string[]) =>
  ids.map((id) => data.columns.find((column) => column.id === id) as data.ExportColumn);
const all = pick("number", "day", "left", "customer", "volume", "slip", "remark");

describe("textOf", () => {
  it("writes for spreadsheets what the region expects", () => {
    const german = { locale: "de-DE", timeZone: "Europe/Berlin" };
    expect(textOf([row], all, "spreadsheet", german)).toBe(
      '\ufeffNumber;Day;Left the yard;Customer;Volume in m³;Delivery note;Remark\r\nL-1;08.11.2026;08.11.2026 23:40;"Åsen; Boats";"3,25";"\t003404341610940215";\'=1+1\r\n',
    );
    const american = { locale: "en-US", timeZone: "UTC" };
    const text = textOf([row], all, "spreadsheet", american);
    expect(text).toContain("Number,Day,");
    expect(text).toContain("L-1,11/08/2026,");
    expect(text).toContain(",3.25,");
  });

  it("writes for programs the same in every region", () => {
    const wanted =
      'number,day,left,customer,volume,slip,remark\r\nL-1,2026-11-08,2026-11-08T22:40:00.000Z,"Åsen; Boats",3.25,003404341610940215,=1+1\r\n';
    for (const locale of ["de-DE", "en-US", "ar-EG"]) {
      expect(textOf([row], all, "programs", { locale, timeZone: "Asia/Tokyo" })).toBe(wanted);
    }
    expect(JSON.parse(textOf([row], pick("volume", "place"), "json", { locale: "de" }))).toEqual([
      { volume: 3.25, place: null },
    ]);
  });

  it("keeps the digits that a spreadsheet can read, also where the page has others", () => {
    const text = textOf([row], pick("day", "volume"), "spreadsheet", { locale: "ar-EG" });
    expect(text).toMatch(/2026/);
    expect(text).toContain("3.25");
    expect(decimalOf("fr-FR")).toBe(",");
  });

  it("writes moments so that a spreadsheet takes them for moments", () => {
    const left = (locale: string) =>
      textOf([row], pick("left"), "spreadsheet", { locale, timeZone: "UTC" }).split("\r\n")[1];
    // A comma, a narrow space or the marks of Arabic between them, and Excel reads a text.
    expect(left("en-US")).toBe("11/08/2026 10:40 PM");
    expect(left("en-GB")).toBe("08/11/2026 22:40");
    expect(left("ar-EG")).toMatch(/^[\d/]+ 10:40 [^\u200e\u200f]+$/);
  });

  it("leaves a date that is none as it came", () => {
    const bad = { ...row, day: "", left: "soon" };
    const options = { locale: "en-US", timeZone: "UTC" };
    for (const format of ["spreadsheet", "programs"] as const) {
      expect(textOf([bad], pick("number", "day", "left"), format, options)).toContain("L-1,,soon");
    }
  });

  it("takes an amount that comes as a text for a number", () => {
    const text = textOf([{ volume: "12.50" }], pick("volume"), "spreadsheet", { locale: "de-DE" });
    expect(text).toContain('"12,5"');
  });

  it("keeps texts of digits as they are, which a spreadsheet would make a number or a day of", () => {
    const remarks = ["1-2", "1.10", "12E4", "3/4", "10:30", "50%", "003", "123456789012"];
    const cell = (remark: string) =>
      textOf([{ remark, place: "x" }], pick("remark", "place"), "spreadsheet", {
        locale: "en-US",
      }).split("\r\n")[1];
    for (const remark of remarks) expect(cell(remark)).toBe(`"\t${remark}",x`);
    for (const remark of ["7", "0", "12 boards", "L-1"]) expect(cell(remark)).toBe(`${remark},x`);
  });

  it("reckons the size from a few rows", () => {
    expect(sizeOf("ab1234", "ab", 2, 10)).toBe(22);
    expect(sizeOf("ab", "ab", 0, 10)).toBe(2);
  });
});

describe("orderOf", () => {
  it("puts the ticked ones first, and leaves out what isn't there", () => {
    const columns = pick("number", "day", "customer");
    expect(orderOf(["customer", "gone", "number"], columns)).toEqual(["customer", "number", "day"]);
  });
});

describe("ExportDialog", () => {
  const { labels } = data;
  const saved = () => {
    const blobs: Blob[] = [];
    vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
      blobs.push(blob as Blob);
      return "blob:x";
    });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    return { blobs, click };
  };
  const rowsFor = (count: number) =>
    Array.from({ length: count }, (_, at) => ({ ...row, number: `L-${at + 1}` }));
  const getRows = vi.fn(async (_: string, { limit }: GetRowsOptions) => rowsFor(limit));
  /** Until the fetch is over: after a `doMock` each one asks vitest first, which may be busy for seconds. */
  const fetched = () =>
    act(async () => void (await import("./export-dialog-panel").catch(() => {})));
  async function dialog() {
    await fetched();
    const panel = await screen.findByRole("dialog", { name: data.text.title });
    await act(async () => {});
    return panel;
  }
  const press = async (name: string | RegExp) => {
    await act(async () => void fireEvent.click(screen.getByRole("button", { name })));
    if (name === labels.open) await dialog();
  };
  const choose = (name: string | RegExp) =>
    act(async () => void fireEvent.click(screen.getByRole("radio", { name })));
  const look = () => screen.getByRole("region", { name: labels.look });
  URL.createObjectURL ??= () => "";
  URL.revokeObjectURL ??= () => {};

  it("says so when the dialog can't be fetched, and tries again with the next press", async () => {
    vi.doMock("./export-dialog-panel", () => {
      throw new Error("offline");
    });
    // It counts from the first fetch after it.
    await fetched();
    const onOpenChange = vi.fn();
    render(<ExportDialog onOpenChange={onOpenChange} />);
    const opener = screen.getByRole("button", { name: labels.open });
    await act(async () => void fireEvent.click(opener));
    await fetched();
    expect(await screen.findByText(labels.lost)).toBeTruthy();
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    expect(screen.queryByRole("dialog")).toBeNull();
    vi.doUnmock("./export-dialog-panel");
    await fetched();
    await press(labels.open);
    expect(screen.queryByText(labels.lost)).toBeNull();
    expect(onOpenChange.mock.calls).toEqual([[true], [false], [true]]);
  });

  it("fetches the dialog when somebody is about to press, and opens nothing by that", async () => {
    render(<ExportDialog />);
    const opener = screen.getByRole("button", { name: labels.open });
    fireEvent.pointerEnter(opener);
    act(() => opener.focus());
    await act(async () => {});
    expect(screen.queryByRole("dialog")).toBeNull();
    await press(labels.open);
  });

  it("shows the first lines as they will stand in the file, and makes the whole", async () => {
    const { blobs, click } = saved();
    render(<ExportDialog getRows={getRows} />);
    await press(labels.open);
    await choose(/CSV for programs/);
    const seen = look().querySelector("pre")?.textContent ?? "";
    expect(seen.split("\r\n")).toHaveLength(7);
    await press("Export 340 rows");
    expect(click).toHaveBeenCalledTimes(1);
    const text = await (blobs[0] as Blob).text();
    expect(text.startsWith(seen)).toBe(true);
    expect(text.trim().split("\r\n")).toHaveLength(341);
    expect(screen.getByText(/deliveries-.*\.csv is ready/)).toBeTruthy();
    await press(labels.again);
    expect(click).toHaveBeenCalledTimes(2);
  });

  it("shows for a spreadsheet what is read back from the file", async () => {
    render(<ExportDialog getRows={getRows} locale="de-DE" />);
    await press(labels.open);
    const table = within(look()).getByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(6);
    expect(table.textContent).toContain("3,25");
    expect(table.textContent).toContain("08.11.2026");
    expect(screen.getByText(/with a semicolon between the fields/)).toBeTruthy();
  });

  it("takes the columns, their order and the file from a saved form, and never the rows", async () => {
    const onRemember = vi.fn();
    render(<ExportDialog getRows={getRows} onRemember={onRemember} />);
    await press(labels.open);
    await choose(/The ones you ticked/);
    await choose(/JSON/);
    await press(labels.remember);
    const name = screen.getByRole("textbox", { name: labels.rememberAs });
    await act(async () => {
      fireEvent.change(name, { target: { value: " For me " } });
    });
    await press(labels.save);
    expect(onRemember).toHaveBeenCalledWith({
      name: "For me",
      columns: data.start.columns,
      format: "json",
    });
  });

  it("says what is missing when no column is ticked, and names the locked ones", async () => {
    render(<ExportDialog getRows={getRows} start={{ ...data.start, columns: ["price"] }} />);
    await press(labels.open);
    await press("Export 340 rows");
    expect(screen.getAllByText(labels.noColumns).length).toBeGreaterThan(1);
    expect(getRows).not.toHaveBeenCalledWith("matching", expect.objectContaining({ limit: 340 }));
    await press("0 of 14 columns");
    expect(screen.getByText("Price: Only the bookkeeping may export prices.")).toBeTruthy();
    await act(async () => void fireEvent.click(screen.getByRole("checkbox", { name: "Customer" })));
    expect(look().textContent).toContain("Åsen; Boats");
  });

  it("leaves no file behind when it is stopped, and says so", async () => {
    const { click } = saved();
    let signal: AbortSignal | undefined;
    const slow = (_: string, options: GetRowsOptions) => {
      if (options.limit === 5) return Promise.resolve(rowsFor(5));
      signal = options.signal;
      options.onProgress?.(120);
      return new Promise<data.Row[]>((_done, fail) => {
        options.signal.addEventListener("abort", () => fail(new Error("gone")));
      });
    };
    render(<ExportDialog getRows={slow} />);
    await press(labels.open);
    await press("Export 340 rows");
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("120");
    expect(document.activeElement?.textContent).toBe(labels.stop);
    await press(labels.stop);
    expect(signal?.aborted).toBe(true);
    expect(click).not.toHaveBeenCalled();
    expect(screen.getByText(labels.stopped)).toBeTruthy();
    expect(document.activeElement?.textContent).toBe("Export 340 rows");
  });

  it("says when the rows don't come, for the look and for the file", async () => {
    const fails = vi.fn(() => Promise.reject(new Error("offline")));
    render(<ExportDialog getRows={fails} />);
    await press(labels.open);
    expect(screen.getByText(labels.noLook)).toBeTruthy();
    await press("Export 340 rows");
    expect(screen.getByText(labels.failed)).toBeTruthy();
  });

  it("asks for no more lines than there are rows, and for new ones each time it opens", async () => {
    let filter = "Lund";
    const answers: (() => void)[] = [];
    const slow = vi.fn(
      (_: string, { limit }: GetRowsOptions) =>
        new Promise<data.Row[]>((done) => {
          const customer = filter;
          answers.push(() => done(rowsFor(limit).map((one) => ({ ...one, customer }))));
        }),
    );
    render(<ExportDialog getRows={slow} />);
    await press(labels.open);
    await act(async () => answers.at(-1)?.());
    expect(look().textContent).toContain("Lund");
    await choose(/The ones you ticked/);
    await act(async () => answers.at(-1)?.());
    expect(within(look()).getAllByRole("row")).toHaveLength(4);
    await press(labels.cancel);
    filter = "Ystad";
    await press(labels.open);
    // Until the new ones are there nothing is shown, least of all the lines of the last filter.
    expect(look().textContent).not.toContain("Lund");
    await act(async () => answers.at(-1)?.());
    expect(look().textContent).toContain("Ystad");
  });

  it("says how many rows the file has, above all when they are others than was said", async () => {
    saved();
    const { rerender } = render(<ExportDialog getRows={getRows} />);
    await press(labels.open);
    await press("Export 340 rows");
    expect(screen.getByText(/It has 340 rows\./)).toBeTruthy();
    await press(labels.back);
    rerender(<ExportDialog getRows={async (_, { limit }) => rowsFor(Math.min(limit, 338))} />);
    await press("Export 340 rows");
    expect(screen.getByText(/It has 338 rows, and not 340\./)).toBeTruthy();
  });

  it("chooses rows that there are when it opens", async () => {
    const [chosen, matching] = data.scopes as [data.Scope, data.Scope];
    const page = (count: number) => (
      <ExportDialog
        getRows={getRows}
        scopes={[
          { ...chosen, count: 0 },
          { ...matching, count },
        ]}
      />
    );
    const { rerender } = render(page(0));
    rerender(page(12));
    await press(labels.open);
    expect(screen.getByRole("button", { name: "Export 12 rows" })).toBeTruthy();
  });

  it("stops at once, also when the rows come all the same", async () => {
    const { click } = saved();
    let come: (rows: data.Row[]) => void = () => {};
    const deaf = (_: string, { limit }: GetRowsOptions) =>
      limit === 5 ? Promise.resolve(rowsFor(5)) : new Promise<data.Row[]>((done) => (come = done));
    render(<ExportDialog getRows={deaf} />);
    await press(labels.open);
    await press("Export 340 rows");
    await press(labels.stop);
    expect(screen.getByText(labels.stopped)).toBeTruthy();
    const late = come;
    await press("Export 340 rows");
    await act(async () => late(rowsFor(340)));
    expect(click).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: labels.stop })).toBeTruthy();
  });

  it("takes a no that is returned for one", async () => {
    const no = { ok: false as const, message: "Your export limit is reached." };
    const { rerender } = render(<ExportDialog getRows={async () => no} />);
    await press(labels.open);
    expect(screen.getByText(labels.noLook)).toBeTruthy();
    expect(screen.getByRole("button", { name: labels.retry })).toBeTruthy();
    await press("Export 340 rows");
    expect(screen.getByText(no.message)).toBeTruthy();
    rerender(<ExportDialog getRows={getRows} onAsk={async () => no} atOnce={10} />);
    await press(labels.ask);
    expect(screen.queryByText(labels.asked)).toBeNull();
    expect(screen.getByText(no.message)).toBeTruthy();
  });

  it("still tells what became of a file that was asked for when it was closed meanwhile", async () => {
    let fail: (reason: unknown) => void = () => {};
    const onAsk = () => new Promise((_, reject) => (fail = reject));
    const page = (open: boolean) => (
      <ExportDialog getRows={getRows} onAsk={onAsk} atOnce={10} open={open} />
    );
    const { rerender } = render(page(true));
    await dialog();
    await press(labels.ask);
    rerender(page(false));
    await act(async () => fail(new TypeError("Failed to fetch")));
    rerender(page(true));
    expect(screen.getByText(labels.notAsked)).toBeTruthy();
  });

  it("offers to remember the choices only where somebody keeps them, and says when it failed", async () => {
    const { rerender } = render(<ExportDialog getRows={getRows} />);
    await press(labels.open);
    expect(screen.queryByRole("button", { name: labels.remember })).toBeNull();
    const onRemember = vi.fn().mockResolvedValueOnce({ ok: false }).mockResolvedValueOnce({});
    rerender(<ExportDialog getRows={getRows} onRemember={onRemember} />);
    await press(labels.remember);
    const name = screen.getByRole("textbox", { name: labels.rememberAs });
    await act(async () => void fireEvent.change(name, { target: { value: "Mine" } }));
    await press(labels.save);
    expect(screen.getByText(labels.notSaved)).toBeTruthy();
    expect(screen.getByRole("combobox", { name: labels.form }).textContent).toBe(labels.noForm);
    await press(labels.save);
    expect(screen.getByRole("combobox", { name: labels.form }).textContent).toBe("Mine");
  });

  it("has a large file made on the server, and can then be closed", async () => {
    const onAsk = vi.fn(async () => {});
    render(<ExportDialog getRows={getRows} onAsk={onAsk} atOnce={1000} />);
    await press(labels.open);
    await choose(/Every delivery/);
    expect(screen.getByText(/2,100 rows are made on the server/)).toBeTruthy();
    await press(labels.ask);
    expect(onAsk).toHaveBeenCalledWith({
      scope: "all",
      columns: data.start.columns,
      format: "spreadsheet",
    });
    expect(screen.getByText(labels.asked)).toBeTruthy();
    const close = screen.getAllByRole("button", { name: labels.close }).at(-1) as HTMLElement;
    await act(async () => void fireEvent.click(close));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});
