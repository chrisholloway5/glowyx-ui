// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { ExportDialog, type GetRowsOptions } from "./export-dialog";
import { orderOf } from "./export-dialog-choices";
import * as data from "./export-dialog-data";
import { decimalOf, sizeOf, textOf } from "./export-dialog-file";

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
      '\ufeffNumber;Day;Left the yard;Customer;Volume in m³;Delivery note;Remark\r\nL-1;08.11.2026;"08.11.2026, 23:40";"Åsen; Boats";"3,25";"\t003404341610940215";\'=1+1\r\n',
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
  const press = (name: string | RegExp) =>
    act(async () => void fireEvent.click(screen.getByRole("button", { name })));
  const choose = (name: string | RegExp) =>
    act(async () => void fireEvent.click(screen.getByRole("radio", { name })));
  const look = () => screen.getByRole("region", { name: labels.look });
  URL.createObjectURL ??= () => "";
  URL.revokeObjectURL ??= () => {};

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
