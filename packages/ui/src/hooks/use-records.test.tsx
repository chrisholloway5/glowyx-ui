import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { describe, expect, it, vi } from "vitest";
import { type RecordsSave, type UseRecordsOptions, useRecords } from "./use-records.js";

interface Task {
  id: string;
  title: string;
  done?: boolean;
}

const rows: Task[] = [
  { id: "a", title: "Order the oak", done: false },
  { id: "b", title: "Call Ada", done: false },
  { id: "c", title: "Send the bill", done: true },
];
const getId = (task: Task) => task.id;

type Options = Partial<UseRecordsOptions<Task>>;
const use = (options: Options = {}) => {
  const hook = renderHook(
    (props: Options) => useRecords<Task>({ rows, getId, ...options, ...props }),
    { initialProps: {}, wrapper: StrictMode },
  );
  return {
    ...hook,
    now: () => hook.result.current,
    ids: () => hook.result.current.rows.map(getId).join(" "),
    row: (id: string) => hook.result.current.rows.find((task) => task.id === id),
    /** Runs an action, and gives what it returns. */
    run: <T,>(action: (records: typeof hook.result.current) => T): T => {
      let result: T | undefined;
      act(() => {
        result = action(hook.result.current);
      });
      return result as T;
    },
    /** Rows from the server: other objects each time. */
    refetch: (next: Task[]) => hook.rerender({ rows: structuredClone(next) }),
  };
};

/** A server whose answers wait until they are given. */
function server() {
  const calls: {
    change: RecordsSave<Task>;
    signal: AbortSignal;
    resolve: (rows?: Task[]) => Promise<void>;
    reject: (error?: unknown) => Promise<void>;
  }[] = [];
  const onSave = vi.fn(
    (change: RecordsSave<Task>, { signal }: { signal: AbortSignal }) =>
      new Promise<undefined | Task[]>((resolve, reject) => {
        calls.push({
          change,
          signal,
          resolve: (rows) => act(async () => resolve(rows)),
          reject: (error) => act(async () => reject(error)),
        });
      }),
  );
  const call = (at: number) => {
    const found = calls.at(at);
    if (!found) throw new Error(`There is no call ${at}`);
    return found;
  };
  return { onSave, calls, call };
}

const edit = (id: string, patch: Partial<Task>) =>
  rows.map((row) => (row.id === id ? { ...row, ...patch } : row));

describe("in memory", () => {
  it("adds, changes and removes, and hands on the same rows while nothing is changed", () => {
    const { now, ids, row, run, rerender } = use();
    expect(now().rows).toBe(rows);
    rerender({});
    expect(now().rows).toBe(rows);
    run(({ add }) => add({ id: "d", title: "Sweep" }, { at: 1 }));
    run(({ update }) => update(["a", "c"], { done: true }));
    run(({ remove }) => remove("b"));
    expect(ids()).toBe("a d c");
    expect(row("a")).toEqual({ id: "a", title: "Order the oak", done: true });
    expect(now().isPending("a")).toBe(false);
    expect(now().lastChange).toEqual({
      id: "change-3",
      kind: "remove",
      ids: ["b"],
      status: "saved",
    });
  });

  it("undoes one change and leaves the later ones", () => {
    const { ids, row, run } = use();
    const first = run(({ update }) => update(["a", "c"], { done: true, title: "Same" }));
    const second = run(({ remove }) => remove(["a", "b"]));
    run(({ update }) => update("c", { title: "Later" }));
    expect(ids()).toBe("c");
    expect(run(({ undo }) => undo(second))).toBe(true);
    expect(ids()).toBe("a b c");
    expect(run(({ undo }) => undo(first))).toBe(true);
    expect(row("a")).toEqual(rows[0]);
    expect(row("c")).toEqual({ id: "c", title: "Later", done: true });
    expect(run(({ undo }) => undo(first))).toBe(false);
    expect(run(({ undo }) => undo("unknown"))).toBe(false);

    const added = run(({ add }) => add({ id: "d", title: "Sweep" }, { at: 0 }));
    expect(ids()).toBe("d a b c");
    run(({ undo }) => undo(added));
    expect(ids()).toBe("a b c");
  });

  it("shows the last of two changes to one field, also when that is what the row had", () => {
    const { row, run } = use();
    run(({ update }) => update(["a", "b"], { done: true, title: "Same" }));
    run(({ update }) => update("a", { done: false }));
    expect(row("a")).toEqual({ id: "a", title: "Same", done: false });
    expect(row("b")).toEqual({ id: "b", title: "Same", done: true });
  });

  it("undoes one change after the other, back to the start", () => {
    const { row, ids, run } = use();
    const made = ["One", "Two", "Three"].map((title) =>
      run(({ update }) => update("a", { title })),
    );
    const removed = run(({ remove }) => remove("a"));
    expect(run(({ undo }) => undo(removed))).toBe(true);
    expect(ids()).toBe("a b c");
    expect(row("a")?.title).toBe("Three");
    for (const before of ["Two", "One", "Order the oak"]) {
      expect(run(({ undo }) => undo(made.pop() ?? ""))).toBe(true);
      expect(row("a")?.title).toBe(before);
    }
  });

  it("does nothing for a row that isn't there", () => {
    const { now, run } = use();
    const id = run(({ update }) => update("z", { done: true }));
    expect(now().lastChange).toBeNull();
    expect(run(({ undo }) => undo(id))).toBe(false);
  });
});

describe("saving", () => {
  it("shows a change at once and keeps it during a refetch, until the rows have it", async () => {
    const { onSave, call } = server();
    const { now, row, run, refetch } = use({ onSave });
    run(({ update }) => update("a", { done: true }));
    expect(row("a")?.done).toBe(true);
    expect(now().isPending("a")).toBe(true);
    expect(now().isPending("b")).toBe(false);
    expect(call(0).change).toEqual({
      id: "change-1",
      kind: "update",
      ids: ["a"],
      patch: { done: true },
      rows: [{ ...rows[0], done: true }],
    });

    refetch(edit("b", { title: "Call Bo" }));
    expect(row("a")?.done).toBe(true);
    expect(row("b")?.title).toBe("Call Bo");
    await call(0).resolve();
    expect(now().isPending("a")).toBe(false);
    // An answer that was asked for before the save.
    refetch(rows);
    expect(row("a")?.done).toBe(true);
    refetch(edit("a", { done: true }));
    // Saved and seen: what the server says from now on counts.
    refetch(rows);
    expect(row("a")?.done).toBe(false);
  });

  it("gives way when the server's rows are newer than the change", async () => {
    const { onSave, call } = server();
    const { row, run, refetch } = use({ onSave });
    run(({ update }) => update("a", { title: "  Oak " }));
    await call(0).resolve();
    refetch(edit("a", { title: "Oak" }));
    expect(row("a")?.title).toBe("Oak");
  });

  it("takes the saved rows that the server returns", async () => {
    const { onSave, call } = server();
    const { row, run, refetch } = use({ onSave });
    run(({ update }) => update("a", { title: "  Oak " }));
    await call(0).resolve([{ id: "a", title: "Oak", done: true }]);
    expect(row("a")).toEqual({ id: "a", title: "Oak", done: true });
    refetch(edit("a", { title: "Oak, 3 m" }));
    expect(row("a")).toEqual({ id: "a", title: "Oak, 3 m", done: false });
  });

  it("puts back only what was refused, and says why until it is sent again", async () => {
    const { onSave, call } = server();
    const { now, row, run } = use({ onSave });
    run(({ update }) => update("a", { title: "Oak" }));
    run(({ update }) => update("b", { done: true }));
    const why = new Error("You may not rename it");
    await call(0).reject(why);
    expect(row("a")).toEqual(rows[0]);
    expect(row("b")?.done).toBe(true);
    expect(now().errorOf("a")).toBe(why);
    expect(now().errorOf("b")).toBeUndefined();
    expect(now().lastChange).toMatchObject({ kind: "update", status: "failed", error: why });

    run(({ retry }) => retry("a"));
    expect(now().errorOf("a")).toBeUndefined();
    expect(row("a")?.title).toBe("Oak");
    await call(2).reject();
    expect(now().errorOf("a")).toBeInstanceOf(Error);
    run(({ dismiss }) => dismiss("a"));
    expect(now().errorOf("a")).toBeUndefined();
    run(({ retry }) => retry("a"));
    expect(onSave).toHaveBeenCalledTimes(3);
  });

  it("forgets a refusal when another change takes its place", async () => {
    const { onSave, call } = server();
    const { now, run } = use({ onSave });
    run(({ update }) => update("a", { title: "Oak" }));
    await call(0).reject();
    run(({ update }) => update("a", { done: true }));
    expect(now().errorOf("a")).toBeDefined();
    run(({ update }) => update("a", { title: "Elm" }));
    expect(now().errorOf("a")).toBeUndefined();
  });

  it("takes a handler that throws, or answers at once", () => {
    const onChange = vi.fn();
    const { now, row, run } = use({
      onChange,
      onSave: ({ kind }) => {
        if (kind === "remove") throw new Error("No");
        return [{ id: "a", title: "Saved" }];
      },
    });
    run(({ update }) => update("a", { title: "Oak" }));
    expect(row("a")?.title).toBe("Saved");
    run(({ remove }) => remove("a"));
    expect(row("a")).toBeDefined();
    expect(now().errorOf("a")).toEqual(new Error("No"));
    expect(onChange.mock.calls.map(([change]) => `${change.kind} ${change.status}`)).toEqual([
      "update pending",
      "update saved",
      "remove pending",
      "remove failed",
    ]);
  });

  it("sends changes to one row in order, and those to others side by side", async () => {
    const { onSave, call, calls } = server();
    const { row, run } = use({ onSave });
    run(({ update }) => {
      update("a", { title: "One" });
      update("a", { title: "Two" });
      update("b", { title: "Other" });
      update(["a", "b"], { done: true });
    });
    expect(calls.map(({ change }) => change.patch)).toEqual([{ title: "One" }, { title: "Other" }]);
    expect(row("a")).toEqual({ id: "a", title: "Two", done: true });
    await call(0).reject();
    expect(call(2).change.patch).toEqual({ title: "Two" });
    expect(row("a")?.title).toBe("Two");
    await call(1).resolve();
    expect(calls).toHaveLength(3);
    await call(2).resolve();
    expect(call(3).change.ids).toEqual(["a", "b"]);
  });

  it("removes a row that the server has removed too, without an error", async () => {
    const { onSave, call } = server();
    const { now, ids, run, refetch } = use({ onSave });
    run(({ remove }) => remove("a"));
    expect(call(0).change.rows).toEqual([rows[0]]);
    refetch(rows.slice(1));
    await call(0).resolve();
    expect(ids()).toBe("b c");
    expect(now().errorOf("a")).toBeUndefined();
    refetch(rows);
    expect(ids()).toBe("a b c");
  });

  it("shows what the server has when an undo is refused", async () => {
    const { onSave, call } = server();
    const { ids, row, now, run } = use({ onSave });
    const changed = run(({ update }) => update("a", { title: "Oak" }));
    const removed = run(({ remove }) => remove("b"));
    await call(0).resolve();
    await call(1).resolve();
    run(({ undo }) => undo(changed));
    run(({ undo }) => undo(removed));
    expect(ids()).toBe("a b c");
    await call(2).reject();
    await call(3).reject();
    expect(row("a")?.title).toBe("Oak");
    expect(now().errorOf("a")).toBeInstanceOf(Error);
    expect(ids()).toBe("a c");
  });

  it("goes back to what the row had before, not to what was refused", async () => {
    const { onSave, call } = server();
    const { row, run } = use({ onSave });
    run(({ update }) => update("a", { title: "Refused" }));
    const second = run(({ update }) => update("a", { title: "Oak" }));
    await call(0).reject();
    await call(1).resolve();
    run(({ undo }) => undo(second));
    expect(call(2).change.patch).toEqual({ title: "Order the oak" });

    const third = run(({ update }) => update("b", { title: "Elm" }));
    await call(3).reject();
    run(({ retry }) => retry("b"));
    await call(4).resolve();
    expect(run(({ undo }) => undo(third))).toBe(true);
    expect(row("b")?.title).toBe("Call Ada");
  });

  it("sends only the rows that are left once some of the refused ones are forgotten", async () => {
    const { onSave, call } = server();
    const { run } = use({ onSave });
    run(({ remove }) => remove(["a", "b"]));
    await call(0).reject();
    run(({ dismiss }) => dismiss("a"));
    run(({ retry }) => retry("b"));
    expect(call(1).change).toMatchObject({ ids: ["b"], rows: [rows[1]] });
  });

  it("goes on saving after the list has left the page", async () => {
    const { onSave, call, calls } = server();
    const { run, unmount } = use({ onSave });
    run(({ update }) => {
      update("a", { title: "One" });
      update("a", { title: "Two" });
    });
    unmount();
    expect(call(0).signal.aborted).toBe(false);
    await call(0).resolve();
    expect(calls).toHaveLength(2);
  });
});

describe("an added row", () => {
  it("keeps its place and its key when the server's id comes, and changes follow it", async () => {
    const { onSave, call } = server();
    const { now, ids, run, refetch } = use({ onSave });
    run(({ add }) => add({ id: "new", title: "Sweep" }, { at: 1 }));
    run(({ update }) => update("new", { done: true }));
    expect(ids()).toBe("a new b c");
    expect(now().keyOf("new")).toBe("new");
    await call(0).resolve([{ id: "s-9", title: "Sweep", done: false }]);
    expect(ids()).toBe("a s-9 b c");
    expect(now().currentId("new")).toBe("s-9");
    expect(now().keyOf("s-9")).toBe("new");
    expect(now().isPending("new")).toBe(true);
    expect(call(1).change).toMatchObject({ ids: ["s-9"], rows: [{ id: "s-9", done: true }] });
    await call(1).resolve();
    // The row below has gone, and the next one says where it stands.
    refetch([...rows.filter(({ id }) => id !== "b"), { id: "s-9", title: "Sweep", done: true }]);
    expect(ids()).toBe("a c s-9");
    expect(now().keyOf("s-9")).toBe("new");
  });

  it("isn't there twice, or on another page, once new rows come", async () => {
    const { onSave, call } = server();
    const { ids, run, refetch } = use({ onSave });
    run(({ add }) => add({ id: "new", title: "Sweep" }));
    await call(0).resolve();
    refetch(rows);
    expect(ids()).toBe("a b c new");
    refetch([...rows, { id: "s-9", title: "Sweep" }]);
    expect(ids()).toBe("a b c s-9");
  });

  it("stays while the rows only gain others that were added here", async () => {
    const { onSave, call } = server();
    const { ids, run, refetch } = use({ onSave });
    run(({ add }) => add({ id: "x", title: "Sweep" }));
    run(({ add }) => add({ id: "y", title: "Dust" }));
    await call(0).resolve();
    await call(1).resolve();
    // Asked for between the two saves.
    refetch([...rows, { id: "x", title: "Sweep" }]);
    expect(ids()).toBe("a b c x y");
  });

  it("is there once when it was removed, came back and got another id", async () => {
    const { onSave, call } = server();
    const { ids, run, refetch } = use({ onSave });
    const removed = run(({ remove }) => remove("b"));
    await call(0).resolve();
    run(({ undo }) => undo(removed));
    await call(1).resolve([{ id: "s-2", title: "Call Ada" }]);
    expect(ids()).toBe("a s-2 c");
    refetch([rows[0] as Task, { id: "s-2", title: "Call Ada" }, rows[2] as Task]);
    expect(ids()).toBe("a s-2 c");
  });

  it("is sent and brought back with the server's id when it was removed at once", async () => {
    const { onSave, call } = server();
    const { ids, run } = use({ onSave });
    run(({ add }) => add({ id: "new", title: "Sweep" }));
    const removed = run(({ remove }) => remove("new"));
    await call(0).resolve([{ id: "s-9", title: "Sweep" }]);
    expect(call(1).change).toMatchObject({ ids: ["s-9"], rows: [{ id: "s-9" }] });
    await call(1).resolve();
    run(({ undo }) => undo(removed));
    expect(ids()).toBe("a b c s-9");
  });

  it("holds back changes to it while it was refused", async () => {
    const { onSave, call, calls } = server();
    const { ids, now, row, run } = use({ onSave });
    run(({ add }) => add({ id: "new", title: "Sweep" }));
    run(({ update }) => update("new", { done: true }));
    await call(0).reject();
    expect(ids()).toBe("a b c");
    expect(now().errorOf("new")).toBeInstanceOf(Error);
    expect(calls).toHaveLength(1);
    run(({ retry }) => retry("new"));
    expect(row("new")?.done).toBe(true);
    await call(1).resolve();
    expect(calls).toHaveLength(3);
    await call(2).resolve();

    run(({ add }) => add({ id: "other", title: "Dust" }));
    run(({ update }) => update("other", { done: true }));
    await call(3).reject();
    run(({ dismiss }) => dismiss("other"));
    expect(calls).toHaveLength(4);
    expect(now().isPending("other")).toBe(false);
  });
});

describe("undo", () => {
  it("sends the opposite of what was saved", async () => {
    const { onSave, call, calls } = server();
    const { ids, now, run, refetch } = use({ onSave });
    const id = run(({ remove }) => remove(["a", "b"]));
    await call(0).resolve();
    refetch(rows.slice(2));
    expect(run(({ undo }) => undo(id))).toBe(true);
    expect(ids()).toBe("a b c");
    expect(call(1).change).toMatchObject({ kind: "add", ids: ["a", "b"], rows: rows.slice(0, 2) });
    expect(now().lastChange).toMatchObject({ status: "pending", undoes: id });
    await call(1).resolve();

    const done = run(({ update }) => update(["a", "c"], { done: true }));
    await call(2).resolve();
    run(({ undo }) => undo(done));
    // Only one of the two was open before.
    expect(calls.slice(3).map(({ change }) => [change.ids, change.patch])).toEqual([
      [["a"], { done: false }],
      [["c"], { done: true }],
    ]);
  });

  it("aborts an update on its way, and then sends the opposite", async () => {
    const { onSave, call, calls } = server();
    const { row, now, run } = use({ onSave });
    const id = run(({ update }) => update("a", { done: true }));
    expect(run(({ undo }) => undo(id))).toBe(true);
    expect(row("a")?.done).toBe(false);
    expect(call(0).signal.aborted).toBe(true);
    expect(calls).toHaveLength(1);
    await call(0).reject(new DOMException("Aborted", "AbortError"));
    expect(now().errorOf("a")).toBeUndefined();
    expect(calls).toHaveLength(2);
    expect(call(1).change.patch).toEqual({ done: false });
    await call(1).resolve();
    expect(row("a")?.done).toBe(false);
    expect(calls).toHaveLength(2);
  });

  it("waits to hear what came of an added or a removed row", async () => {
    const { onSave, call, calls } = server();
    const { ids, run } = use({ onSave });
    const added = run(({ add }) => add({ id: "new", title: "Sweep" }));
    const removed = run(({ remove }) => remove("b"));
    const refused = run(({ remove }) => remove("c"));
    for (const id of [added, removed, refused]) expect(run(({ undo }) => undo(id))).toBe(true);
    expect(ids()).toBe("a b c");
    expect(calls).toHaveLength(3);
    await call(0).resolve([{ id: "s-9", title: "Sweep" }]);
    expect(call(3).change).toMatchObject({ kind: "remove", ids: ["s-9"] });
    await call(1).resolve();
    expect(call(4).change).toMatchObject({ kind: "add", ids: ["b"] });
    await call(2).reject();
    expect(calls).toHaveLength(5);
    expect(ids()).toBe("a b c");
  });

  it("never sends what was still waiting", async () => {
    const { onSave, call, calls } = server();
    const { row, run } = use({ onSave });
    run(({ update }) => update("a", { title: "One" }));
    const second = run(({ update }) => update("a", { title: "Two" }));
    expect(run(({ undo }) => undo(second))).toBe(true);
    expect(row("a")?.title).toBe("One");
    await call(0).resolve();
    expect(calls).toHaveLength(1);
  });

  it("returns false when the row has gone, or was changed again", async () => {
    const { onSave, call } = server();
    const { run, refetch } = use({ onSave });
    const first = run(({ update }) => update("a", { done: true }));
    const second = run(({ update }) => update("b", { title: "Two" }));
    await call(0).resolve();
    await call(1).resolve();
    run(({ update }) => update("b", { title: "Three" }));
    expect(run(({ undo }) => undo(second))).toBe(false);
    refetch(rows.slice(1));
    expect(run(({ undo }) => undo(first))).toBe(false);
  });
});
