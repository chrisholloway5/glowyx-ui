// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import {
  type BulkAnswer,
  BulkChange,
  type BulkOptions,
  type Matching,
  type MatchingAnswer,
} from "./bulk-change";
import { applyTo, countsOf, isReady, isSame, planOf, undoTo, verbsOf } from "./bulk-change-apply";
import * as data from "./bulk-change-data";
// Fetched when somebody is about to open it. Here it is ready, or a busy computer would load it within a test's wait.
import "./bulk-change-panel";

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

  it("counts no record that looks the same afterwards", () => {
    // Twice the same tag, or an empty text for nothing, as some servers send it.
    expect(isSame(["a", "a"], ["a", "b"])).toBe(false);
    expect(isSame(["a", "a"], ["a"])).toBe(true);
    const some = [{ id: "1", name: "Kite", values: { maker: "", tags: ["New", "New"] } }];
    expect(planOf(some, [change("maker", "clear")]).changed).toEqual([]);
    expect(planOf(some, [change("tags", "add", ["New"])]).changed).toEqual([]);
    expect(countsOf(some, "maker")).toEqual([[null, 1]]);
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
  /** Until the fetch is over: after a `doMock` each one asks vitest first, which may be busy for seconds. */
  const fetched = () => act(async () => void (await import("./bulk-change-panel").catch(() => {})));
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

  // Each counts from the first fetch after it, so that one is made here.
  async function offline() {
    vi.doMock("./bulk-change-panel", () => {
      throw new Error("offline");
    });
    await fetched();
  }
  async function online() {
    vi.doUnmock("./bulk-change-panel");
    await fetched();
  }

  it("says so when the dialog can't be fetched, and tries again with the next press", async () => {
    await offline();
    const onOpenChange = vi.fn();
    render(<BulkChange onOpenChange={onOpenChange} />);
    const opener = screen.getByRole("button", { name: labels.open });
    await act(async () => void fireEvent.click(opener));
    await fetched();
    expect(await screen.findByText(labels.lost)).toBeTruthy();
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    expect(screen.queryByRole("dialog")).toBeNull();
    await online();
    await press(labels.open);
    expect(screen.queryByText(labels.lost)).toBeNull();
    expect(onOpenChange.mock.calls).toEqual([[true], [false], [true]]);
  });

  it("fetches the dialog when somebody is about to press, and opens nothing by that", async () => {
    render(<BulkChange />);
    const opener = screen.getByRole("button", { name: labels.open });
    fireEvent.pointerEnter(opener);
    act(() => opener.focus());
    await act(async () => {});
    expect(screen.queryByRole("dialog")).toBeNull();
    await press(labels.open);
  });

  it("says that the dialog is on its way where the page has the button", async () => {
    const panel = await vi.importActual("./bulk-change-panel");
    let arrive = () => {};
    const arrival = new Promise((come) => (arrive = () => come(panel)));
    await new Promise<void>((asked) => {
      vi.doMock("./bulk-change-panel", () => {
        asked();
        return arrival;
      });
      render(<BulkChange open />);
    });
    const waiting = await screen.findByRole("button", { name: labels.open });
    expect(waiting.getAttribute("aria-busy")).toBe("true");
    // It is the page that knows how many are picked, and it hasn't said so here.
    expect(screen.queryByText(data.text.summary)).toBeNull();
    arrive();
    await dialog();
    expect(waiting.isConnected).toBe(false);
    await online();
  });

  it("stands in for a dialog that can't be fetched where the page has the button", async () => {
    await offline();
    const onOpenChange = vi.fn();
    const page = (open: boolean) => <BulkChange open={open} onOpenChange={onOpenChange} />;
    const { container, rerender } = render(page(true));
    await fetched();
    expect(await screen.findByText(labels.lost)).toBeTruthy();
    const again = screen.getByRole("button", { name: labels.open, description: /could not be/ });
    expect(document.activeElement).toBe(again);
    // A page that takes it away once it is closed would take the message away too.
    expect(onOpenChange).not.toHaveBeenCalled();
    rerender(page(false));
    expect(container.innerHTML).toBe("");
    rerender(page(true));
    await fetched();
    expect(await screen.findByText(labels.lost)).toBeTruthy();
    await online();
    await press(labels.open);
    expect(screen.queryByText(labels.lost)).toBeNull();
    expect(screen.queryByRole("button", { name: labels.open })).toBeNull();
  });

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

  it("takes a no that is returned for one, and says why", async () => {
    const onChange = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, message: "You may not change these." })
      .mockResolvedValueOnce({ ok: false, canceled: true })
      .mockResolvedValueOnce({ done: ["1", "3"], failed: [] });
    const onUndo = vi.fn(async () => ({ ok: false as const, message: "It is too late for that." }));
    await reduced({ onChange, onUndo });
    await press(labels.submit);
    expect(screen.getByText("You may not change these.")).toBeTruthy();
    // Called off at the question who is there: there is nothing to say.
    await press(labels.submit);
    expect(screen.queryByText("You may not change these.")).toBeNull();
    expect(screen.queryByText(labels.failed)).toBeNull();
    expect(screen.getByText("Changes 2 of 4")).toBeTruthy();
    await press(labels.submit);
    expect(screen.getByText("2 articles changed")).toBeTruthy();
    await press(labels.undo);
    expect(screen.getByText("2 articles changed")).toBeTruthy();
    expect(screen.getByText("It is too late for that.")).toBeTruthy();
  });

  it("shows no words of the browser's, and doesn't claim that nothing was changed", async () => {
    await reduced({ onChange: () => Promise.reject(new TypeError("Failed to fetch")) });
    await press(labels.submit);
    expect(screen.queryByText("Failed to fetch")).toBeNull();
    expect(screen.getByText(labels.failed)).toBeTruthy();
  });

  it("says that somebody has stopped it only when somebody has", async () => {
    await reduced({ onChange: async () => ({ done: ["1"], failed: [] }) });
    await press(labels.submit);
    const { textContent } = screen.getByRole("dialog");
    expect(textContent).toContain(labels.notReached(1, "1"));
    expect(textContent).not.toContain("You stopped it");
  });

  it("offers no Undo that only pretends beside a change that was made", async () => {
    await reduced({ onChange: async (ids) => ({ done: ids, failed: [] }) });
    await press(labels.submit);
    expect(screen.getByText("2 articles changed")).toBeTruthy();
    expect(screen.queryByRole("button", { name: labels.undo })).toBeNull();
  });

  it("counts one that is in both lists once, among those that failed", async () => {
    const failed = [{ id: "3", reason: "Half of it was refused." }];
    await reduced({ onChange: async () => ({ done: ["1", "3"], failed }) });
    await press(labels.submit);
    expect(screen.getByText("1 of 2 articles changed")).toBeTruthy();
  });

  it("shows on a second try only those that are tried again", async () => {
    const onChange = vi
      .fn()
      .mockResolvedValueOnce({ done: ["1"], failed: [{ id: "3", reason: "Open elsewhere." }] })
      .mockReturnValueOnce(new Promise(() => {}));
    await reduced({ onChange });
    await press(labels.submit);
    await press("Try the 1 again");
    const rows = within(look()).getAllByRole("row").slice(1);
    expect(rows.map((row) => row.textContent)).toEqual(["DrumFull rateReduced rate"]);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuemax")).toBe("1");
  });

  it("takes no second press of a double click for Stop, and shows that Stop was pressed", async () => {
    let signal: AbortSignal | undefined;
    await reduced({
      onChange: (_ids, _changes, options) => {
        signal = options.signal;
        return new Promise(() => {});
      },
    });
    await press(labels.submit);
    const stop = screen.getByRole("button", { name: labels.stop });
    await act(async () => void fireEvent.click(stop, { detail: 2 }));
    expect(signal?.aborted).toBe(false);
    await act(async () => void fireEvent.click(stop, { detail: 1 }));
    expect(signal?.aborted).toBe(true);
    expect(stop.getAttribute("aria-busy")).toBe("true");
  });

  it("shows what has come of it when the page has closed it meanwhile", async () => {
    let finish: (answer: BulkAnswer) => void = () => {};
    const onChange = vi.fn(() => new Promise<BulkAnswer>((done) => (finish = done)));
    const page = (open: boolean) => <BulkChange records={four} onChange={onChange} open={open} />;
    const { rerender } = render(page(true));
    await dialog();
    await pick(labels.field, "Tax class");
    await pick(labels.value, "Reduced rate");
    await press(labels.submit);
    rerender(page(false));
    rerender(page(true));
    expect(screen.getByRole("progressbar")).toBeTruthy();
    rerender(page(false));
    await act(async () => finish({ done: ["1", "3"], failed: [] }));
    rerender(page(true));
    expect(screen.getByText("2 articles changed")).toBeTruthy();
    rerender(page(false));
    rerender(page(true));
    expect(screen.getByRole("combobox", { name: labels.field })).toBeTruthy();
  });

  it("sends no value with a field that is emptied", async () => {
    const onChange = vi.fn(async (ids: readonly string[]) => ({ done: ids, failed: [] }));
    render(<BulkChange records={four} onChange={onChange} />);
    await press(labels.open);
    await pick(labels.field, "Tags");
    await pick(labels.value, "Summer");
    await userEvent.keyboard("{Escape}");
    await pick(labels.how, labels.verbs.clear);
    expect(screen.getByRole("group", { name: "Tags, empty it" })).toBeTruthy();
    await press(labels.submit);
    expect(onChange).toHaveBeenCalledWith(["1"], [change("tags", "clear")], expect.anything());
  });

  it("takes a double click or a key that is held for one press", async () => {
    const onChange = vi.fn(async (ids: readonly string[]) => ({ done: ids, failed: [] }));
    await reduced({ onChange, onCount: async () => ({ all: 4, changed: 3 }) });
    await press(labels.submit);
    // The number is another by now, and nobody has read it.
    const submit = screen.getByRole("button", { name: labels.submit });
    await act(async () => void fireEvent.click(submit, { detail: 2 }));
    expect(fireEvent.keyDown(submit, { key: "Enter", repeat: true })).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
    await press(labels.submit);
    expect(onChange).toHaveBeenCalledTimes(1);
    // Where Change stood stands Close, and what has come of it isn't read yet either.
    const close = screen
      .getAllByRole("button", { name: labels.close })
      .find((button) => button.closest("[data-slot$=footer]")) as HTMLElement;
    await act(async () => void fireEvent.click(close, { detail: 2 }));
    expect(screen.getByText("2 of 3 articles changed")).toBeTruthy();
  });

  it("keeps the title of the records it was opened with", async () => {
    const { rerender } = render(<BulkChange records={four} title="Change 4 articles" />);
    await fetched();
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: labels.open })));
    expect(await screen.findByRole("dialog", { name: "Change 4 articles" })).toBeTruthy();
    // A page that loads its list again after the change has nothing ticked any more.
    rerender(<BulkChange records={[]} title="Change 0 articles" />);
    expect(screen.getByRole("dialog", { name: "Change 4 articles" })).toBeTruthy();
  });

  it("asks Undo for those that are perhaps changed as well", async () => {
    const onChange = vi
      .fn()
      // Of the second nobody knows: it is in both lists.
      .mockResolvedValueOnce({ done: ["1", "3"], failed: [{ id: "3", reason: "No answer." }] })
      .mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const onUndo = vi.fn(async (done: readonly { id: string }[]) => done.map(({ id }) => id));
    await reduced({ onChange, onUndo });
    await press(labels.submit);
    expect(screen.getByText("1 of 2 articles changed")).toBeTruthy();
    await press("Try the 1 again");
    expect(screen.getByText(labels.failed)).toBeTruthy();
    await press(labels.undo);
    expect(onUndo.mock.calls[0]?.[0].map(({ id }) => id)).toEqual(["1", "3"]);
    expect(screen.getByText("2 articles as before again")).toBeTruthy();
  });

  it("asks Undo for those of a second try that got no answer", async () => {
    const onChange = vi
      .fn()
      .mockResolvedValueOnce({ done: ["1"], failed: [{ id: "3", reason: "Open elsewhere." }] })
      .mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const onUndo = vi.fn(async (_done: readonly { id: string }[]) => ["1"]);
    await reduced({ onChange, onUndo });
    await press(labels.submit);
    await press("Try the 1 again");
    await press(labels.undo);
    expect(onUndo.mock.calls[0]?.[0].map(({ id }) => id)).toEqual(["1", "3"]);
    // Nobody has changed the other one since: it never was.
    expect(screen.getByText("1 article as before again")).toBeTruthy();
    expect(screen.queryByText(/changed by somebody else/)).toBeNull();
  });

  it("doesn't say that nothing was changed when nobody knows, and offers Undo", async () => {
    const failed = ["1", "3"].map((id) => ({ id, reason: "No answer came." }));
    await reduced({ onChange: async () => ({ done: ["1", "3"], failed }), onUndo: async () => [] });
    await press(labels.submit);
    expect(screen.queryByText(labels.noneDone)).toBeNull();
    expect(screen.getByText(labels.unclear)).toBeTruthy();
    expect(screen.getByRole("button", { name: labels.undo })).toBeTruthy();
  });

  it("changes nothing in a field that is gone", async () => {
    const page = (fields: data.BulkField[]) => <BulkChange records={four} fields={fields} />;
    const { rerender } = render(page([field("tax"), field("group")]));
    await press(labels.open);
    await pick(labels.field, "Tax class");
    await pick(labels.value, "Reduced rate");
    expect(screen.getByText("Changes 2 of 4")).toBeTruthy();
    rerender(page([field("group")]));
    expect(screen.queryByText(/^Changes/)).toBeNull();
  });

  it("keeps the choices when nothing went through", async () => {
    await reduced({ onChange: () => Promise.reject(new Error("The server is asleep.")) });
    await press(labels.submit);
    expect(screen.getByText("The server is asleep.")).toBeTruthy();
    expect(screen.getByText("Changes 2 of 4")).toBeTruthy();
    expect(document.activeElement?.textContent?.trim()).toBe(labels.submit);
  });

  describe("a count from the server before anything is changed", () => {
    const done = async (ids: readonly string[]) => ({ done: ids, failed: [] });

    it("changes nothing when more would change than somebody has read, until they press again", async () => {
      const onChange = vi.fn(done);
      const onCount = vi.fn(async () => ({ all: 4, changed: 3 }));
      await reduced({ onChange, onCount });
      await press(labels.submit);
      expect(onCount).toHaveBeenCalledWith(
        ["1", "3"],
        [change("tax", "set", "Reduced rate")],
        expect.anything(),
      );
      expect(onChange).not.toHaveBeenCalled();
      expect(screen.getByText(labels.askAgain("3", "2"))).toBeTruthy();
      expect(screen.getByText("Changes 3 of 4")).toBeTruthy();
      await press(labels.submit);
      expect(onChange).toHaveBeenCalledTimes(1);
    });

    it("goes on when fewer would change", async () => {
      const onChange = vi.fn(async (_ids: readonly string[], ..._more: unknown[]) => ({
        done: ["1"],
        failed: [],
      }));
      await reduced({ onChange, onCount: async () => ({ all: 3, changed: 1 }) });
      await press(labels.submit);
      expect(onChange.mock.calls[0]?.[2]).toMatchObject({ count: 1 });
      expect(screen.getByText("1 article changed")).toBeTruthy();
    });

    it("changes nothing when it could not be counted, or when it is closed meanwhile", async () => {
      const onChange = vi.fn(done);
      let answer = (_: { all: number; changed: number }) => {};
      const onCount = vi
        .fn()
        .mockRejectedValueOnce(new TypeError("Failed to fetch"))
        .mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
      await reduced({ onChange, onCount });
      await press(labels.submit);
      expect(screen.getByText(labels.notCounted)).toBeTruthy();
      await press(labels.submit);
      await press(labels.cancel);
      await act(async () => answer({ all: 4, changed: 2 }));
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe("all that match, without having them", () => {
    function matching(more: Partial<Matching> = {}) {
      return {
        count: 9_140,
        onCount: vi.fn<Matching["onCount"]>(async () => ({
          all: 9_140,
          changed: 9_000,
          locked: 40,
        })),
        onChange: vi.fn<Matching["onChange"]>(async (_changes, { count }) => ({
          done: count,
          failed: [],
        })),
        ...more,
      };
    }

    it("shows a few as an example, and the numbers of the server", async () => {
      const all = matching();
      await reduced({ matching: all });
      expect(await screen.findByText("Changes 9,000 of 9,140")).toBeTruthy();
      expect(within(look()).getByText(labels.example("2", "9,140"))).toBeTruthy();
      expect(within(look()).getByText(labels.same(100, "100"))).toBeTruthy();
      expect(within(look()).getByText(labels.locked(40, "40"))).toBeTruthy();
      // What the four have is nothing to go by.
      expect(screen.queryByText(/^Now:/)).toBeNull();
      await press(labels.submit);
      expect(all.onCount).toHaveBeenCalledTimes(2);
      expect(all.onChange).toHaveBeenCalledWith(
        [change("tax", "set", "Reduced rate")],
        expect.objectContaining({ count: 9_000 }),
      );
      expect(screen.getByText("9,000 articles changed")).toBeTruthy();
      expect(screen.queryByRole("button", { name: labels.undo })).toBeNull();
      expect(screen.queryByText(/This is a sample/)).toBeNull();
    });

    it("drops the count of an earlier choice, however late it comes", async () => {
      const answers: ((tally: { all: number; changed: number }) => void)[] = [];
      const all = matching({ onCount: () => new Promise((resolve) => answers.push(resolve)) });
      await reduced({ matching: all });
      expect(screen.getByText(labels.counting)).toBeTruthy();
      await pick(labels.value, "Free of tax");
      await act(async () => answers[1]?.({ all: 9_140, changed: 12 }));
      await act(async () => answers[0]?.({ all: 9_140, changed: 9_000 }));
      expect(screen.getByText("Changes 12 of 9,140")).toBeTruthy();
    });

    it("asks once more when it is pressed before the number was there", async () => {
      const onCount = vi
        .fn<Matching["onCount"]>()
        .mockRejectedValueOnce(new TypeError("Failed to fetch"))
        .mockResolvedValue({ all: 9_140, changed: 9_000 });
      const all = matching({ onCount });
      await reduced({ matching: all });
      expect(screen.getByText(labels.notCounted)).toBeTruthy();
      await press(labels.submit);
      expect(all.onChange).not.toHaveBeenCalled();
      expect(screen.getByText(labels.askAgain("9,000", undefined))).toBeTruthy();
      await press(labels.submit);
      expect(all.onChange).toHaveBeenCalledTimes(1);
    });

    it("adds up two tries, and takes both back", async () => {
      const undo = [vi.fn(async () => 5_000), vi.fn(async () => 3_990)] as const;
      const answers: MatchingAnswer[] = [
        {
          done: 5_000,
          failed: [{ id: "77", name: "Top", reason: "Open elsewhere." }],
          undo: undo[0],
        },
        { done: 3_999, failed: [], undo: undo[1] },
      ];
      const onChange = vi.fn<Matching["onChange"]>(async () => answers.shift() as MatchingAnswer);
      await reduced({ matching: matching({ onChange }) });
      await press(labels.submit);
      expect(screen.getByText("5,000 of 9,000 articles changed")).toBeTruthy();
      expect(screen.getByText("Top")).toBeTruthy();
      expect(screen.getByText(labels.notReached(3_999, "3,999"))).toBeTruthy();
      await press(labels.retry("4,000"));
      expect(onChange.mock.calls[1]?.[1]).toMatchObject({ count: 4_000 });
      expect(screen.getByText("8,999 of 9,000 articles changed")).toBeTruthy();
      await press(labels.undo);
      expect(undo[1].mock.invocationCallOrder[0]).toBeLessThan(
        undo[0].mock.invocationCallOrder[0] as number,
      );
      expect(screen.getByText("8,990 articles as before again")).toBeTruthy();
      expect(screen.getByText(labels.later(9, "9"))).toBeTruthy();
    });
  });

  describe("all that match, when an answer is lost", () => {
    const count = async () => ({ all: 9_140, changed: 9_000 });
    const lost = () => Promise.reject(new TypeError("Failed to fetch"));

    it("takes no try back twice when a later one can't be taken back", async () => {
      const undo = [
        vi.fn<() => Promise<number>>().mockImplementationOnce(lost).mockResolvedValue(5_000),
        vi.fn(async () => 4_000),
      ] as const;
      const onChange = vi
        .fn<Matching["onChange"]>()
        .mockResolvedValueOnce({ done: 5_000, failed: [], undo: undo[0] })
        .mockResolvedValueOnce({ done: 4_000, failed: [], undo: undo[1] });
      await reduced({ matching: { count: 9_140, onCount: count, onChange } });
      await press(labels.submit);
      await press(labels.goOn("4,000"));
      await press(labels.undo);
      expect(screen.getByText(labels.undoFailed)).toBeTruthy();
      await press(labels.undo);
      expect(undo[1]).toHaveBeenCalledTimes(1);
      expect(undo[0]).toHaveBeenCalledTimes(2);
      expect(screen.getByText("9,000 articles as before again")).toBeTruthy();
      expect(screen.queryByText(/changed by somebody else/)).toBeNull();
    });

    it("says after Undo that a try without an answer isn't taken back", async () => {
      const onChange = vi
        .fn<Matching["onChange"]>()
        .mockImplementationOnce(lost)
        .mockResolvedValueOnce({ done: 4_000, failed: [], undo: async () => 4_000 });
      const onCount = vi
        .fn<Matching["onCount"]>(async () => ({ all: 9_140, changed: 4_000 }))
        .mockImplementationOnce(count)
        .mockImplementationOnce(count);
      await reduced({ matching: { count: 9_140, onCount, onChange } });
      await press(labels.submit);
      expect(screen.getByText(labels.failed)).toBeTruthy();
      await press(labels.submit);
      expect(screen.getByText("4,000 articles changed")).toBeTruthy();
      await press(labels.undo);
      expect(screen.getByText("4,000 articles as before again")).toBeTruthy();
      expect(screen.getByText(labels.unsure)).toBeTruthy();
    });

    it("doesn't say that nothing was changed when the second try got no answer", async () => {
      const failed = [{ id: "77", name: "Top", reason: "Open elsewhere." }];
      const onChange = vi
        .fn<Matching["onChange"]>()
        .mockResolvedValueOnce({ done: 0, failed })
        .mockImplementationOnce(lost);
      await reduced({ matching: { count: 9_140, onCount: count, onChange } });
      await press(labels.submit);
      expect(screen.getByText(labels.noneDone)).toBeTruthy();
      await press(labels.retry("9,000"));
      expect(screen.queryByText(labels.noneDone)).toBeNull();
      expect(screen.getByText(labels.unclear)).toBeTruthy();
    });

    it("doesn't hang when the answer isn't one", async () => {
      const onChange = async () => ({}) as MatchingAnswer;
      await reduced({ matching: { count: 9_140, onCount: count, onChange } });
      await press(labels.submit);
      expect(screen.getByText(labels.failed)).toBeTruthy();
      expect(screen.queryByRole("button", { name: labels.stop })).toBeNull();
    });
  });

  it("draws the dialog alone where the page has a button of its own", async () => {
    const { container, rerender } = render(<BulkChange records={four} open={false} />);
    expect(container.innerHTML).toBe("");
    rerender(<BulkChange records={four} open />);
    await dialog();
    expect(container.textContent).toBe("");
  });
});
