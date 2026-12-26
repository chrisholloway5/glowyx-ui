// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { type BulkAnswer, BulkChange, type BulkOptions } from "./bulk-change";
import { applyTo, countsOf, isReady, isSame, planOf, undoTo, verbsOf } from "./bulk-change-apply";
import * as data from "./bulk-change-data";

afterEach(cleanup);

testSectionContract(BulkChange, {
  // A button and a line, which belong to the table they stand over.
  landmark: "none",
  level: 0,
  optional: { summary: null },
  data,
  // In the dialog, which the tests below open.
  later: [
    data.text.title,
    ...data.fields.flatMap(({ label, options }) => [label, ...options]),
    ...data.records.flatMap(({ name, locked }) => [name, locked ?? ""]),
  ],
});

const { records } = data;
const field = (id: string) => data.fields.find((one) => one.id === id) as data.BulkField;
const change = (field: string, verb: data.Verb, value: data.Value = null): data.Change => ({
  field,
  verb,
  value,
});

describe("planOf", () => {
  it("changes nothing with a field that isn't picked or has no value", () => {
    const open = [change("", "set"), change("group", "set"), change("tags", "add", [])];
    expect(open.some(isReady)).toBe(false);
    expect(planOf(records, open).changed).toEqual([]);
    const [first] = records;
    const after = applyTo(first?.values ?? {}, [...open, change("tax", "set", "Reduced rate")]);
    expect(after).toEqual({ ...first?.values, tax: "Reduced rate" });
  });

  it("empties a field only when that was chosen", () => {
    expect(verbsOf(field("group"))).toEqual(["set"]);
    expect(verbsOf(field("tags"))).toEqual(["add", "remove", "set", "clear"]);
    expect(applyTo({ maker: "Hall 1" }, [change("maker", "clear")])).toEqual({ maker: null });
    expect(planOf(records, [change("maker", "set", "")]).changed).toEqual([]);
  });

  it("doesn't count those that have the value already, nor those that are locked", () => {
    const { changed, same, locked } = planOf(records, [change("group", "set", "Wooden toys")]);
    expect(locked).toHaveLength(4);
    expect(same.every(({ values }) => values.group === "Wooden toys")).toBe(true);
    expect(changed.some(({ record }) => record.values.group === "Wooden toys")).toBe(false);
    expect(changed.length + same.length + locked.length).toBe(80);
  });

  it("adds and removes tags without touching the others", () => {
    const values = { tags: ["New", "Summer"] };
    expect(applyTo(values, [change("tags", "add", ["Summer", "Handmade"])]).tags).toEqual([
      "New",
      "Summer",
      "Handmade",
    ]);
    const both = [change("tags", "remove", ["New"]), change("tags", "add", ["Christmas"])];
    expect(applyTo(values, both).tags).toEqual(["Summer", "Christmas"]);
    expect(isSame(["a", "b"], ["b", "a"])).toBe(true);
    expect(isSame([], null)).toBe(true);
  });
});

describe("undoTo", () => {
  it("leaves alone what somebody has changed since", () => {
    const before = { group: "Games", tax: "Full rate", tags: ["New"] };
    const after = { group: "Baby", tax: "Reduced rate", tags: ["New"] };
    const now = { group: "Dolls", tax: "Reduced rate", tags: ["Summer"] };
    expect(undoTo(now, before, after)).toEqual({
      group: "Dolls",
      tax: "Full rate",
      tags: ["Summer"],
    });
    expect(undoTo({ ...now, tax: "Free of tax" }, before, after)).toBeNull();
  });
});

it("countsOf says how often each value is there, with those that have none", () => {
  const some = [["a", "b"], ["a"], []].map((tags, at) => ({
    id: String(at),
    name: "",
    values: { tags },
  }));
  expect(countsOf(some, "tags")).toEqual([
    ["a", 2],
    ["b", 1],
    [null, 1],
  ]);
});

describe("BulkChange", () => {
  const { labels } = data;
  const four: data.BulkRecord[] = [
    { id: "1", name: "Kite", values: { group: "Games", tags: ["New"], tax: "Full rate" } },
    { id: "2", name: "Rope", values: { group: "Games", tags: [], tax: "Reduced rate" } },
    { id: "3", name: "Drum", values: { group: "Music", tags: [], tax: "Full rate" } },
    {
      id: "4",
      name: "Mill",
      values: { group: "Music", tags: [], tax: "Full rate" },
      locked: "Sold",
    },
  ];
  const press = (name: string | RegExp) =>
    act(async () => void fireEvent.click(screen.getByRole("button", { name })));
  const look = () => screen.getByRole("region", { name: labels.look });
  async function pick(name: string, option: string, at = 0) {
    await userEvent.click(screen.getAllByRole("combobox", { name })[at] as HTMLElement);
    const item = await screen.findByRole("option", { name: option });
    // Base UI lets a press count only on what the pointer has been on.
    fireEvent.pointerMove(item);
    fireEvent.mouseMove(item);
    await act(async () => void fireEvent.click(item));
  }
  async function reduced(props: Partial<Parameters<typeof BulkChange>[0]> = {}) {
    render(<BulkChange records={four} {...props} />);
    await press(labels.open);
    await pick(labels.field, "Tax class");
    await pick(labels.value, "Reduced rate");
  }

  it("shows before and after, and counts only real changes", async () => {
    await reduced();
    expect(screen.getByText("Changes 2 of 4")).toBeTruthy();
    expect(screen.getByText("Now: Full rate (3), Reduced rate (1)")).toBeTruthy();
    const rows = within(look()).getAllByRole("row").slice(1);
    expect(rows.map((row) => row.textContent)).toEqual([
      "KiteFull rateReduced rate",
      "DrumFull rateReduced rate",
    ]);
    expect(look().textContent).toContain("1 article has this already.");
    expect(look().textContent).toContain("Mill: Sold");
    expect(screen.getByRole("group", { name: "Tax class, set to, Reduced rate" })).toBeTruthy();
  });

  it("says what is missing, and does nothing until then", async () => {
    const onChange = vi.fn();
    render(<BulkChange records={four} onChange={onChange} />);
    await press(labels.open);
    await press(labels.submit);
    expect(screen.getByText(labels.needsField)).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("combobox", { name: labels.field }));
    await pick(labels.field, "Tax class");
    await press(labels.submit);
    expect(screen.getByText(labels.needsValue)).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("offers a field once, and tags as often as there are ways", async () => {
    await reduced();
    await press(labels.another);
    const second = screen.getAllByRole("combobox", { name: labels.field })[1] as HTMLElement;
    expect(document.activeElement).toBe(second);
    await userEvent.click(second);
    const options = (await screen.findAllByRole("option")).map(({ textContent }) => textContent);
    expect(options).toEqual(["Group", "Tags", "Workshop"]);
  });

  it("keeps to the records it was opened with", async () => {
    const { rerender } = render(<BulkChange records={four} />);
    await press(labels.open);
    await pick(labels.field, "Tax class");
    await pick(labels.value, "Free of tax");
    rerender(<BulkChange records={four.slice(0, 1)} />);
    expect(screen.getByText("Changes 3 of 4")).toBeTruthy();
  });

  it("lists what was refused with why, tries only those again, and undoes all", async () => {
    const onChange = vi.fn(
      async (ids: readonly string[]): Promise<BulkAnswer> =>
        ids.length > 1
          ? { done: ["1"], failed: [{ id: "3", reason: "Ines Roth has it open." }] }
          : { done: ids, failed: [] },
    );
    const onUndo = vi.fn(async () => ["1"]);
    await reduced({ onChange, onUndo });
    await press(labels.submit);
    expect(onChange).toHaveBeenCalledWith(
      ["1", "3"],
      [change("tax", "set", "Reduced rate")],
      expect.anything(),
    );
    expect(document.activeElement?.textContent?.trim()).toBe("1 of 2 articles changed");
    expect(screen.getByRole("dialog").textContent).toContain("Drum: Ines Roth has it open.");
    await press("Try the 1 again");
    expect(onChange.mock.lastCall?.[0]).toEqual(["3"]);
    expect(document.activeElement?.textContent?.trim()).toBe("2 articles changed");
    await press(labels.undo);
    expect(onUndo).toHaveBeenCalledWith([
      { id: "1", before: four[0]?.values, after: { ...four[0]?.values, tax: "Reduced rate" } },
      { id: "3", before: four[2]?.values, after: { ...four[2]?.values, tax: "Reduced rate" } },
    ]);
    expect(document.activeElement?.textContent?.trim()).toBe("1 article as before again");
    expect(screen.getByText(/1 article changed by somebody else since/)).toBeTruthy();
  });

  it("can be stopped, stays open until then, and goes on with the rest", async () => {
    let finish: (answer: BulkAnswer) => void = () => {};
    let signal: AbortSignal | undefined;
    const onChange = vi.fn((_ids, _changes, options: BulkOptions) => {
      signal = options.signal;
      options.onProgress(1);
      return new Promise<BulkAnswer>((done) => {
        finish = done;
      });
    });
    await reduced({ onChange });
    await press(labels.submit);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("1");
    await act(async () => void fireEvent.keyDown(document.body, { key: "Escape" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(document.activeElement?.textContent?.trim()).toBe(labels.stop);
    await press(labels.stop);
    expect(signal?.aborted).toBe(true);
    await act(async () => finish({ done: ["1"], failed: [] }));
    expect(screen.getByText(/You stopped it. 1 article is as before./)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Go on with the 1" })).toBeTruthy();
    await act(
      async () =>
        void fireEvent.click(
          screen.getAllByRole("button", { name: labels.close }).at(-1) as HTMLElement,
        ),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("keeps the choices when nothing went through", async () => {
    await reduced({ onChange: () => Promise.reject(new Error("The server is asleep.")) });
    await press(labels.submit);
    expect(screen.getByText("The server is asleep.")).toBeTruthy();
    expect(screen.getByText("Changes 2 of 4")).toBeTruthy();
    expect(document.activeElement?.textContent?.trim()).toBe(labels.submit);
  });
});
