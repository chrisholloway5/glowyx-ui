// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { type Changing, TableScreen, type TableScreenProps } from "./table-screen";
import * as data from "./table-screen-data";
import { sampleFirst, sampleNote, sampleServer } from "./table-screen-sample";

const usual: data.ListQuery = {
  search: "",
  filters: [],
  sort: data.views[0]?.state.sort ?? [],
  page: 1,
  pageSize: 25,
};
const nothing: data.ListAnswer = { rows: [], count: 0 };

afterEach(cleanup);

testSectionContract(TableScreen, {
  level: 1,
  looks: [
    // Nothing there yet, for somebody who may only read.
    { newHref: null, server: { find: async () => nothing }, first: nothing },
  ],
  data: { ...data, first: sampleFirst(usual) },
  // Their column is hidden at first.
  later: data.depots,
});

const row = (number: number, more: Partial<data.Delivery> = {}): data.Delivery => ({
  id: `D-${number}`,
  customer: `Customer ${number}`,
  place: "Garrow",
  depot: "Long Yard",
  state: "planned",
  late: false,
  day: "2026-03-18",
  driver: null,
  weight: 100 + number,
  worth: 90,
  version: 1,
  ...more,
});
const rows = (count: number) => Array.from({ length: count }, (_, at) => row(at + 1));

/** Answers when the test says so. */
function server(all: readonly data.Delivery[] = rows(60)) {
  let list = [...all];
  const find = vi.fn<data.ListServer["find"]>(async ({ search, page, pageSize }) => {
    const found = list.filter(({ customer }) => customer.includes(search));
    const from = (page - 1) * Number(pageSize);
    return { rows: found.slice(from, from + Number(pageSize)), count: found.length };
  });
  const change = vi.fn<NonNullable<data.ListServer["change"]>>(async (target) => {
    const before = list;
    const ids = "ids" in target ? target.ids : list.map(({ id }) => id);
    list = list.filter(({ id }) => !ids.includes(id));
    return {
      done: ids.length,
      undo: async () => {
        list = before;
        return { done: ids.length };
      },
    };
  });
  return {
    find,
    change,
    take: (ids: string[]) => (list = list.filter(({ id }) => !ids.includes(id))),
  };
}

let page = 0;
/** Each test has an address of its own, or what one writes late would come into the next. */
beforeEach(() => window.history.replaceState(null, "", `/table-screen-${page++}`));
const at = (search: string) => window.history.replaceState(null, "", search);
const draw = (props: TableScreenProps) => render(<TableScreen storageKey={`${page}`} {...props} />);
const ids = () => screen.queryAllByRole("rowheader").map((cell) => cell.textContent);
const settled = () => act(async () => {});
const tick = (id: string) => userEvent.click(screen.getByRole("checkbox", { name: `Tick ${id}` }));
const isTicked = (id: string) =>
  screen.getByRole("checkbox", { name: `Tick ${id}` }).getAttribute("aria-checked") === "true";
const press = async (name: string | RegExp) =>
  userEvent.click(await screen.findByRole("button", { name }));

describe("what the address says", () => {
  it("asks for the page, the filters, the sorting and the search that stand there", async () => {
    at("?q=mill&state=failed,delivered&-depot=%22Long+Yard%22&sort=-weight,id&page=3&size=50");
    const { find } = server();
    draw({ server: { find } });
    await settled();
    const [query] = find.mock.calls[0] ?? [];
    expect(query).toMatchObject({
      search: "mill",
      sort: [
        { column: "weight", direction: "descending" },
        { column: "id", direction: "ascending" },
      ],
      page: 3,
      pageSize: 50,
    });
    expect(query?.filters).toMatchObject([
      { field: "state", operator: "is", value: ["failed", "delivered"] },
      { field: "depot", operator: "is-not" },
    ]);
  });

  it("drops what makes no sense, and what somebody may not see", async () => {
    at("?q=%E0%A4%A&page=-4&size=9999&sort=-worth,colour&state=gone&worth=10..&hidden=depot,worth");
    const { find } = server();
    draw({ server: { find }, withheld: ["worth"] });
    await settled();
    expect(find.mock.calls.at(-1)?.[0]).toMatchObject({
      page: 1,
      pageSize: 25,
      sort: usual.sort,
      filters: [],
    });
    await press(/^Columns/);
    expect(await screen.findByRole("checkbox", { name: "Weight" })).toBeTruthy();
    expect(screen.queryByText("Worth")).toBeNull();
  });

  it("says so when the choice of the columns can’t be fetched, and fetches it with the next press", async () => {
    vi.doMock("./table-screen-column-list", () => {
      throw new TypeError("Failed to fetch dynamically imported module");
    });
    draw({ server: { find: server().find } });
    await settled();
    await press(/^Columns/);
    expect(await screen.findByText(data.labels.columnsLost)).toBeTruthy();
    vi.doUnmock("./table-screen-column-list");
    await press(data.labels.retry);
    expect(await screen.findByRole("checkbox", { name: "Weight" })).toBeTruthy();
    expect(screen.queryByText(data.labels.columnsLost)).toBeNull();
  });

  it("adds an entry for a page and a view, and begins at page 1 with another filter", async () => {
    const { find } = server();
    draw({ server: { find } });
    await settled();
    const push = vi.spyOn(window.history, "pushState");
    await press("Page 2");
    await waitFor(() => expect(window.location.search).toBe("?page=2"));
    await userEvent.click(screen.getByRole("radio", { name: /^Late/ }));
    await waitFor(() => expect(window.location.search).toMatch(/view=late/));
    const params = new URLSearchParams(window.location.search);
    expect(params.get("late")).toBe("true");
    expect(params.get("sort")).toBe("day");
    expect(params.has("page")).toBe(false);
    expect(push).toHaveBeenCalledTimes(2);
    push.mockRestore();
  });

  it("leaves out a view that asks for a withheld column", async () => {
    draw({ server: server(), withheld: ["weight"] });
    await settled();
    expect(screen.getByRole("radio", { name: /^Late/ })).toBeTruthy();
    expect(screen.queryByRole("radio", { name: /^Not weighed/ })).toBeNull();
  });
});

describe("a server that is slow, fails or answers late", () => {
  it("drops an answer that another question has overtaken", async () => {
    const answers: ((answer: data.ListAnswer) => void)[] = [];
    const signals: AbortSignal[] = [];
    const find: data.ListServer["find"] = (_, { signal }) => {
      signals.push(signal);
      return new Promise((resolve) => answers.push(resolve));
    };
    draw({ server: { find }, first: { rows: rows(25), count: 60 } });
    await press("Page 2");
    await press("Page 3");
    expect(signals[0]?.aborted).toBe(true);
    await act(async () => answers[1]?.({ rows: [row(903)], count: 60 }));
    expect(ids()).toEqual(["D-903"]);
    await act(async () => answers[0]?.({ rows: [row(902)], count: 60 }));
    expect(ids()).toEqual(["D-903"]);
  });

  it("keeps the rows that stand there when the list can't be loaded again", async () => {
    const find = vi.fn<data.ListServer["find"]>().mockRejectedValueOnce(new TypeError("no net"));
    draw({ server: { find }, first: { rows: rows(3), count: 3 } });
    await press("Load again");
    expect(await screen.findByText(data.labels.failedOver)).toBeTruthy();
    expect(ids()).toHaveLength(3);
    find.mockResolvedValueOnce({ rows: rows(2), count: 2 });
    await press("Try again");
    await waitFor(() => expect(ids()).toHaveLength(2));
    expect(screen.queryByText(data.labels.failedOver)).toBeNull();
  });

  it("says that it takes long, and gives up in the end", async () => {
    vi.useFakeTimers();
    try {
      draw({ server: { find: () => new Promise(() => {}) } });
      expect(screen.queryByText(data.labels.slow)).toBeNull();
      await act(() => vi.advanceTimersByTimeAsync(6_100));
      expect(screen.getByText(data.labels.slow)).toBeTruthy();
      await act(() => vi.advanceTimersByTimeAsync(25_000));
      expect(screen.queryByText(data.labels.slow)).toBeNull();
      expect(screen.getByText(data.labels.failed)).toBeTruthy();
      // Not that there is nothing: nobody knows.
      expect(screen.queryByText(data.labels.empty)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("asks again when somebody comes back to the window after a while", async () => {
    vi.useFakeTimers();
    try {
      const { find } = server();
      draw({ server: { find }, first: { rows: rows(3), count: 3 } });
      fireEvent.blur(window);
      await act(() => vi.advanceTimersByTimeAsync(5_000));
      fireEvent.focus(window);
      expect(find).not.toHaveBeenCalled();
      fireEvent.blur(window);
      await act(() => vi.advanceTimersByTimeAsync(31_000));
      fireEvent.focus(window);
      await act(() => vi.advanceTimersByTimeAsync(0));
      expect(find).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("steps back when the last page is gone", async () => {
    at("?page=3");
    const mine = server(rows(51));
    draw({ server: mine });
    await waitFor(() => expect(ids()).toEqual(["D-51"]));
    await tick("D-51");
    await press("Delete");
    await waitFor(() => expect(ids()).toHaveLength(25));
    await waitFor(() => expect(window.location.search).toBe("?page=2"));
  });
});

describe("a change", () => {
  it("does it at once to a few, says so, and takes it back", async () => {
    const mine = server(rows(5));
    draw({ server: mine });
    await waitFor(() => expect(ids()).toHaveLength(5));
    await tick("D-2");
    await tick("D-4");
    await press("Delete");
    expect(mine.change).toHaveBeenCalledWith(
      { ids: ["D-2", "D-4"], versions: { "D-2": 1, "D-4": 1 } },
      { kind: "delete" },
    );
    expect((await screen.findAllByText("2 deliveries deleted")).length).toBeGreaterThan(0);
    await waitFor(() => expect(ids()).toEqual(["D-1", "D-3", "D-5"]));
    await press("Undo");
    expect((await screen.findAllByText("2 deliveries are as before")).length).toBeGreaterThan(0);
    await waitFor(() => expect(ids()).toEqual(["D-1", "D-2", "D-3", "D-4", "D-5"]));
  });

  it("sends the versions of rows that are ticked on another page too", async () => {
    const mine = server(rows(30).map((one, at) => ({ ...one, version: at + 1 })));
    draw({ server: mine });
    await waitFor(() => expect(ids()).toHaveLength(25));
    await tick("D-2");
    await press("Page 2");
    await waitFor(() => expect(ids()).toHaveLength(5));
    await tick("D-28");
    expect(screen.getByText("1 not on this page")).toBeTruthy();
    await press("Delete");
    expect(mine.change.mock.calls[0]?.[0]).toEqual({
      ids: ["D-2", "D-28"],
      versions: { "D-2": 2, "D-28": 28 },
    });
  });

  it("leaves what was refused ticked, and says why", async () => {
    const change = vi.fn(async () => ({
      done: 1,
      failed: [{ id: "D-1", reason: "Somebody has changed it." }],
    }));
    draw({ server: { ...server(rows(5)), change } });
    await waitFor(() => expect(ids()).toHaveLength(5));
    await tick("D-1");
    await tick("D-2");
    await press("Delete");
    expect((await screen.findAllByText("D-1: Somebody has changed it.")).length).toBeGreaterThan(0);
    expect(
      screen.getAllByText("1 delivery deleted. 1 could not be changed").length,
    ).toBeGreaterThan(0);
    expect(isTicked("D-1")).toBe(true);
    expect(isTicked("D-2")).toBe(false);
    // There is nothing to put back that the server doesn't know how to.
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("counts all that match once more before it asks, and says when it is another number", async () => {
    const mine = server(rows(60));
    draw({ server: mine });
    await waitFor(() => expect(ids()).toHaveLength(25));
    await userEvent.click(screen.getByRole("checkbox", { name: "Tick all on this page" }));
    await press("Tick all 60");
    mine.take(["D-59", "D-60"]);
    await press("Delete");
    const dialog = await screen.findByRole("alertdialog", { name: "Delete 58 deliveries?" });
    expect(dialog.textContent).toContain("58 match by now. There were 60 when you ticked them.");
    expect(mine.change).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    expect(mine.change).toHaveBeenCalledWith(
      { query: { search: "", filters: [] }, count: 58 },
      { kind: "delete" },
    );
    expect((await screen.findAllByText("58 deliveries deleted")).length).toBeGreaterThan(0);
  });

  it("asks before it changes more than 25, and does nothing on Cancel", async () => {
    at("?size=50");
    const mine = server(rows(50));
    draw({ server: mine });
    await waitFor(() => expect(ids()).toHaveLength(50));
    await userEvent.click(screen.getByRole("checkbox", { name: "Tick all on this page" }));
    await press("Delete");
    const dialog = await screen.findByRole("alertdialog", { name: "Delete 50 deliveries?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(mine.change).not.toHaveBeenCalled();
    expect(isTicked("D-1")).toBe(true);
  });

  it("shows what the server says, and doesn't claim to know when none answered", async () => {
    const change = vi
      .fn<NonNullable<data.ListServer["change"]>>()
      .mockRejectedValueOnce(new Error("The yard is closed. Nothing was changed."))
      .mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const mine = { ...server(rows(5)), change };
    draw({ server: mine });
    await waitFor(() => expect(ids()).toHaveLength(5));
    await tick("D-1");
    await press("Delete");
    expect(
      (await screen.findAllByText("The yard is closed. Nothing was changed.")).length,
    ).toBeGreaterThan(0);
    expect(isTicked("D-1")).toBe(true);
    const asked = mine.find.mock.calls.length;
    await press("Delete");
    expect((await screen.findAllByText(data.labels.silent)).length).toBeGreaterThan(0);
    await waitFor(() => expect(mine.find.mock.calls.length).toBeGreaterThan(asked));
  });

  it("takes a no that is returned for a no, of the change and of its undoing", async () => {
    const change = vi
      .fn<NonNullable<data.ListServer["change"]>>()
      .mockResolvedValueOnce({ ok: false, message: "The yard is closed." })
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce({ done: 1, undo: async () => ({ ok: false, message: "Too late." }) });
    draw({ server: { ...server(rows(5)), change } });
    await waitFor(() => expect(ids()).toHaveLength(5));
    await tick("D-1");
    await press("Delete");
    expect((await screen.findAllByText("The yard is closed.")).length).toBeGreaterThan(0);
    expect(isTicked("D-1")).toBe(true);
    await press("Delete");
    expect((await screen.findAllByText(data.labels.refused)).length).toBeGreaterThan(0);
    await press("Delete");
    await press("Undo");
    expect((await screen.findAllByText("Too late.")).length).toBeGreaterThan(0);
  });

  it("offers nothing to somebody who may only read", async () => {
    const { find } = server(rows(3));
    draw({ server: { find }, newHref: null });
    await waitFor(() => expect(ids()).toHaveLength(3));
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("link", { name: "New delivery" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Export" })).toBeNull();
    await press("Actions for D-1");
    expect((await screen.findAllByRole("menuitem")).map((item) => item.textContent)).toEqual([
      "Open",
    ]);
  });

  it("hands what is ticked to a dialog of yours, and loads the list after it", async () => {
    let given: Changing | undefined;
    const mine = server(rows(5));
    draw({
      server: mine,
      renderChange: (changing, done) => {
        given = changing;
        return (
          <button type="button" onClick={() => done(true)}>
            Finish
          </button>
        );
      },
    });
    await waitFor(() => expect(ids()).toHaveLength(5));
    await tick("D-3");
    await press("Change…");
    expect(given).toMatchObject({ count: 1, rows: [{ id: "D-3" }], target: { ids: ["D-3"] } });
    const asked = mine.find.mock.calls.length;
    await press("Finish");
    await waitFor(() => expect(mine.find.mock.calls.length).toBe(asked + 1));
    expect(screen.queryByRole("button", { name: "Finish" })).toBeNull();
    expect(isTicked("D-3")).toBe(false);
  });
});

describe("the sample", () => {
  const { signal } = new AbortController();
  const change = sampleServer.change as NonNullable<data.ListServer["change"]>;

  it("holds ten thousand rows, and sorts what is missing last both ways", async () => {
    const all = await sampleServer.find({ ...usual, pageSize: 100 }, { signal });
    expect(all.count).toBe(10_480);
    for (const direction of ["ascending", "descending"] as const) {
      const sort = [{ column: "weight", direction }];
      const { rows } = await sampleServer.find({ ...usual, sort, pageSize: 100 }, { signal });
      expect(rows.every(({ weight }) => weight !== null)).toBe(true);
      const last = await sampleServer.find(
        { ...usual, sort, page: 105, pageSize: 100 },
        { signal },
      );
      expect(last.rows.at(-1)?.weight).toBeNull();
    }
  });

  it("leaves alone what somebody else has changed since", async () => {
    const [one, other] = sampleFirst(usual).rows;
    if (!one || !other) throw new Error("No rows");
    const versions = { [one.id]: one.version, [other.id]: other.version };
    const target = { ids: [one.id, other.id], versions };
    const first = await change(target, { kind: "state", state: "loading" });
    expect(first).toMatchObject({ done: 2 });
    // With the versions from before, as somebody at another desk still has them.
    const second = await change(target, { kind: "state", state: "failed" });
    expect(second).toMatchObject({ done: 0, failed: [{ id: one.id }, { id: other.id }] });
    const now = { ids: [one.id], versions: { [one.id]: one.version + 1 } };
    await change(now, { kind: "state", state: "delivered" });
    const undone = "undo" in first ? await first.undo?.() : undefined;
    expect(undone).toMatchObject({ done: 1, failed: [{ id: one.id }] });
  });

  it("refuses more than were agreed to", async () => {
    const query = { search: "", filters: [] };
    await expect(change({ query, count: 10 }, { kind: "delete" })).rejects.toThrow("More of them");
  });

  it("says that it keeps nothing", async () => {
    draw({});
    await userEvent.click(
      (await screen.findAllByRole("button", { name: /^Actions for/ }))[0] as HTMLElement,
    );
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
    expect(await screen.findByText(sampleNote, {}, { timeout: 5_000 })).toBeTruthy();
  });
});
