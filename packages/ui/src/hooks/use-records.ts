"use client";

import { useInsertionEffect, useMemo, useState, useSyncExternalStore } from "react";

/** What `onSave` gets: one change, to send to the server. */
export interface RecordsSave<Row> {
  /** The change's own id. Send it along where the server can ignore a change it has already had. */
  id: string;
  kind: "add" | "update" | "remove";
  ids: string[];
  /** What an `update` sets, in every one of the rows. */
  patch?: Partial<Row> | undefined;
  /** The rows as they are to be. For a `remove`: as they were. */
  rows: Row[];
}

/** A change, and how it is doing. */
export interface RecordsChange {
  id: string;
  kind: "add" | "update" | "remove";
  ids: readonly string[];
  /** `undone`: it was taken back. What reverses it at the server is a change of its own. */
  status: "pending" | "saved" | "failed" | "undone";
  /** What `onSave` threw. */
  error?: unknown;
  /** The change that this one reverses. */
  undoes?: string | undefined;
}

export interface UseRecordsOptions<Row> {
  /** The rows from the server. New ones replace what is under the unfinished changes. */
  rows: readonly Row[];
  getId: (row: Row) => string;
  /**
   * Sends a change. The change stays when the promise resolves and is put back when it rejects. Return
   * the saved rows if the server has more to say, such as the id of a new one. Without it everything
   * stays in memory. `signal` tells that people have undone an update while it was on its way.
   */
  onSave?:
    | ((
        change: RecordsSave<Row>,
        options: { signal: AbortSignal },
      ) => undefined | readonly Row[] | Promise<undefined | readonly Row[]> | Promise<void> | void)
    | undefined;
  /** Called when a change is made, saved, refused or undone: the place for a toast. */
  onChange?: ((change: RecordsChange) => void) | undefined;
}

export interface RecordsModel<Row> {
  /** The rows of the server with the changes over them. */
  rows: readonly Row[];
  /**
   * Adds a row, at the end or before the row that is at `at` now. Give it an id of its own, such as
   * `crypto.randomUUID()`: until the server's comes, it is known by that. Returns the change's id.
   */
  add: (row: Row, options?: { at?: number | undefined }) => string;
  /** Changes one row or several. Returns the change's id. */
  update: (ids: string | readonly string[], patch: Partial<Row>) => string;
  /** Removes one row or several. Returns the change's id. */
  remove: (ids: string | readonly string[]) => string;
  /** Reverses one change and leaves the later ones. `false` when there is nothing left to reverse. */
  undo: (changeId: string) => boolean;
  /** Whether a change to the row is on its way. */
  isPending: (id: string) => boolean;
  /** Why the last change to the row was refused, until `retry`, `dismiss` or a change in its place. */
  errorOf: (id: string) => unknown;
  /** Sends what was refused once more. */
  retry: (id: string) => void;
  /** Forgets what was refused. */
  dismiss: (id: string) => void;
  /** The id that a row has now: the server's for an added one, else the same. */
  currentId: (id: string) => string;
  /** The first id of a row, for React's `key`: it doesn't change, so that the focus stays in the row. */
  keyOf: (id: string) => string;
  /** The change that was last made, saved, refused or undone. */
  lastChange: RecordsChange | null;
}

/** One change with all that is needed to draw it, to send it and to reverse it. */
interface Change<Row> {
  id: string;
  kind: "add" | "update" | "remove";
  ids: string[];
  patch?: Partial<Row> | undefined;
  /** The added rows, or the removed ones as they were. */
  rows: Row[];
  /** The rows after each of them, the nearest first: it stands before the first that is still there. */
  before: (readonly string[])[];
  status: "queued" | "sending" | "saved" | "failed";
  /** It was undone while it was on its way. What came of it is known only when it ends. */
  undone: boolean;
  undoes?: string | undefined;
  error?: unknown;
  signal?: AbortController | undefined;
  /** What each row had, in the fields that an update sets. */
  had: Map<string, Partial<Row>>;
  /** What the server returned for each row, over the patch. */
  saved: Map<string, Partial<Row>>;
  /** The server's rows when the change was saved: from what differs then, theirs is the last word. */
  base: Map<string, Row | undefined>;
  baseIds: readonly string[];
}

/** So many finished changes can still be undone. */
const KEPT = 100;
/** So many of the rows below may go before a row loses its place. */
const NEAR = 20;

/** Whether two values of a row are alike. Rows from a refetch are always other objects. */
function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return false;
  if (a instanceof Date || b instanceof Date) {
    return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const names = Object.keys(a);
  return (
    names.length === Object.keys(b).length &&
    names.every((name) => Object.hasOwn(b, name) && same(a[name as never], b[name as never]))
  );
}

type Names<Row> = (keyof Row)[];
const namesOf = <Row>(patch: Partial<Row>) => Object.keys(patch as object) as Names<Row>;
const pick = <Row>(row: Partial<Row>, names: Names<Row>) =>
  Object.fromEntries(names.map((name) => [name, row[name]])) as Partial<Row>;

function createRecords<Row>(options: UseRecordsOptions<Row>) {
  let latest = options;
  /** In the order in which they were made: what is saved and still not in the server's rows, too. */
  let changes: Change<Row>[] = [];
  /** Those that can be undone. */
  let made: Change<Row>[] = [];
  let lastChange: RecordsChange | null = null;
  let count = 0;
  let version = 0;
  const listeners = new Set<() => void>();
  /** From the id that a row was added with to the server's, and back. */
  const given = new Map<string, string>();
  const first = new Map<string, string>();

  const idOf = (row: Row) => latest.getId(row);
  const currentId = (id: string) => given.get(id) ?? id;
  const listOf = (ids: string | readonly string[]) => [
    ...new Set((typeof ids === "string" ? [ids] : ids).map(currentId)),
  ];
  const tell = () => {
    version += 1;
    for (const listener of [...listeners]) listener();
  };

  function report(change: Change<Row>, status: RecordsChange["status"]) {
    const { id, kind, ids, undoes, error } = change;
    lastChange = {
      id,
      kind,
      ids: [...ids],
      status,
      ...(status === "failed" && { error }),
      ...(undoes !== undefined && { undoes }),
    };
    tell();
    latest.onChange?.(lastChange);
  }

  /** Whether the server's rows have a saved change in them, or are newer than it. */
  function isOver(change: Change<Row>, base: Map<string, Row>, baseIds: readonly string[]) {
    if (change.status !== "saved") return false;
    if (change.kind === "remove") return change.ids.every((id) => !base.has(id));
    if (change.kind === "add") {
      if (change.ids.every((id) => base.has(id))) return true;
      // Other rows than then, and ours isn't among them: a filter or another page leaves it out.
      return latest.onSave !== undefined && !same(baseIds, change.baseIds);
    }
    return change.ids.every((id) => {
      if (!base.has(id)) return false;
      const now = base.get(id) as Row;
      const wanted = { ...change.patch, ...change.saved.get(id) } as Partial<Row>;
      const then = change.base.get(id);
      const names = namesOf<Row>(wanted);
      return (
        names.every((name) => same(now[name], wanted[name])) ||
        !then ||
        names.some((name) => !same(now[name], then[name]))
      );
    });
  }

  function unfinished(rows: readonly Row[]): Change<Row>[] {
    if (!changes.some(({ status }) => status === "saved")) return changes;
    const base = new Map(rows.map((row) => [idOf(row), row]));
    const ids = [...base.keys()];
    return changes.filter((change) => !isOver(change, base, ids));
  }

  /** The changes over the server's rows. */
  function draw(rows: readonly Row[], over: readonly Change<Row>[]): readonly Row[] {
    let list = rows;
    for (const change of over) {
      if (change.undone || change.status === "failed") continue;
      const ids = new Set(change.ids);
      if (change.kind === "remove") list = list.filter((row) => !ids.has(idOf(row)));
      else if (change.kind === "update") {
        list = list.map((row) => {
          const id = idOf(row);
          return ids.has(id) ? { ...row, ...change.patch, ...change.saved.get(id) } : row;
        });
      } else {
        const next = [...list];
        change.rows.forEach((row, i) => {
          if (next.some((each) => idOf(each) === idOf(row))) return;
          const places = new Map(next.map((each, at) => [idOf(each), at]));
          const before = change.before[i]?.find((id) => places.has(id));
          const at = before === undefined ? -1 : (places.get(before) ?? -1);
          next.splice(at < 0 ? next.length : at, 0, row);
        });
        list = next;
      }
    }
    return list;
  }

  const shown = () => draw(latest.rows, unfinished(latest.rows));

  function make(
    kind: Change<Row>["kind"],
    ids: string[],
    rest: Partial<Pick<Change<Row>, "patch" | "rows" | "before" | "undoes" | "had">>,
  ): string {
    count += 1;
    const change: Change<Row> = {
      id: `change-${count}`,
      kind,
      ids,
      rows: [],
      before: [],
      had: new Map(),
      ...rest,
      status: "queued",
      undone: false,
      saved: new Map(),
      base: new Map(),
      baseIds: [],
    };
    // Nothing to do, such as for a row that has gone meanwhile.
    if (ids.length === 0) return change.id;
    // What was refused is out of date once a change takes its place.
    changes = changes.filter(
      (old) =>
        old.status !== "failed" ||
        old.kind === "add" ||
        !old.ids.every((id) => ids.includes(id)) ||
        !(
          kind === "remove" ||
          (kind === "update" &&
            old.kind === "update" &&
            namesOf(old.patch ?? {}).every((name) => name in (change.patch ?? {})))
        ),
    );
    changes = [...changes, change];
    made = [...made, change].slice(-KEPT);
    report(change, "pending");
    send();
    return change.id;
  }

  /** Sends what nothing stands before: changes to one row go one after another. */
  function send() {
    const busy = new Set<string>();
    for (const change of changes) {
      const { status, ids, kind } = change;
      if (status === "queued" && !ids.some((id) => busy.has(id))) start(change);
      // What was changed in a row that couldn't be added waits for the row.
      const blocks = change.status === "queued" || change.status === "sending";
      if (blocks || (change.status === "failed" && kind === "add")) {
        for (const id of ids) busy.add(id);
      }
    }
  }

  function start(change: Change<Row>) {
    change.status = "sending";
    change.error = undefined;
    const { onSave } = latest;
    if (!onSave) {
      finish(change);
      return;
    }
    const controller = new AbortController();
    change.signal = controller;
    const { id, kind, ids, patch } = change;
    const has = new Set(ids);
    const rows = kind === "update" ? shown().filter((row) => has.has(idOf(row))) : change.rows;
    try {
      const answer = onSave(
        { id, kind, ids: [...ids], ...(patch && { patch }), rows: [...rows] },
        { signal: controller.signal },
      );
      if (answer && "then" in answer) {
        answer.then(
          (saved) => finish(change, saved ?? undefined),
          (error: unknown) => fail(change, error),
        );
      } else finish(change, answer ?? undefined);
    } catch (error) {
      fail(change, error);
    }
  }

  /** The server has given an added row an id of its own. */
  function rename(from: string, to: string) {
    if (from === to) return;
    const key = first.get(from) ?? from;
    first.set(to, key);
    for (const [old, now] of given) if (now === from) given.set(old, to);
    given.set(from, to);
    for (const change of new Set([...changes, ...made])) {
      change.ids = change.ids.map((id) => (id === from ? to : id));
      change.before = change.before.map((ids) => ids.map((id) => (id === from ? to : id)));
      const had = change.had.get(from);
      if (had) change.had.set(to, had);
    }
  }

  function finish(change: Change<Row>, answer?: readonly Row[]) {
    const base = new Map(latest.rows.map((row) => [idOf(row), row]));
    if (change.kind === "add" && answer) {
      change.rows = change.rows.map((row, i) => {
        const saved = answer[i];
        if (saved === undefined) return row;
        rename(change.ids[i] as string, idOf(saved));
        return saved;
      });
    } else if (change.kind === "update") {
      for (const row of answer ?? []) {
        const id = idOf(row);
        const under = base.get(id);
        if (!change.ids.includes(id)) continue;
        const names = namesOf<Row>(row).filter(
          (name) => name in (change.patch ?? {}) || !under || !same(row[name], under[name]),
        );
        change.saved.set(id, pick(row, names));
      }
    } else if (change.kind === "remove") {
      // Nothing that was saved for these rows before may bring them back.
      changes = changes.filter(
        (old) => old.status !== "saved" || !old.ids.every((id) => change.ids.includes(id)),
      );
    }
    change.status = "saved";
    change.baseIds = [...base.keys()];
    for (const id of change.ids) change.base.set(id, base.get(id));
    if (change.undone) {
      changes = changes.filter((each) => each !== change);
      // The opposite of an update is waiting already.
      if (change.kind !== "update") reverse(change);
      tell();
    } else report(change, "saved");
    send();
  }

  function fail(change: Change<Row>, error: unknown) {
    if (change.undone) {
      changes = changes.filter((each) => each !== change);
      tell();
    } else {
      change.status = "failed";
      change.error = error ?? new Error("The change couldn't be saved");
      report(change, "failed");
    }
    send();
  }

  /** Sends the opposite of a change that the server has. `false` when there is nothing to reverse. */
  function reverse(change: Change<Row>): boolean {
    const { id: undoes, kind, patch = {} } = change;
    const now = new Map(shown().map((row) => [idOf(row), row]));
    if (kind === "add") {
      const rows = change.ids.flatMap((id) => now.get(id) ?? []);
      if (rows.length === 0 && !change.undone) return false;
      const left = rows.length > 0 ? rows : change.rows;
      make("remove", left.map(idOf), { rows: left, before: left.map(() => []), undoes });
      return true;
    }
    if (kind === "remove") {
      const left = change.rows.flatMap((row, i) =>
        now.has(idOf(row)) && !change.undone ? [] : [{ row, before: change.before[i] ?? [] }],
      );
      if (left.length === 0) return false;
      make(
        "add",
        left.map(({ row }) => idOf(row)),
        { rows: left.map(({ row }) => row), before: left.map(({ before }) => before), undoes },
      );
      return true;
    }
    return reverseUpdate(change, now, namesOf(patch));
  }

  function reverseUpdate(change: Change<Row>, now: Map<string, Row>, names: Names<Row>): boolean {
    const later = changes.slice(changes.indexOf(change) + 1);
    /** Rows that had the same go back in one change. */
    const groups: { ids: string[]; patch: Partial<Row> }[] = [];
    for (const id of change.ids) {
      const row = now.get(id);
      const had = change.had.get(id);
      if (!row || !had) continue;
      const wanted = { ...change.patch, ...change.saved.get(id) } as Partial<Row>;
      // A field that has been set again since belongs to the later change.
      const mine = names.filter(
        (name) =>
          same(row[name], wanted[name]) &&
          !later.some(
            (each) =>
              each.kind === "update" &&
              each.status !== "failed" &&
              !each.undone &&
              each.ids.includes(id) &&
              name in (each.patch ?? {}),
          ),
      );
      if (mine.length === 0) continue;
      const patch = pick(had, mine);
      const group = groups.find((each) => same(each.patch, patch));
      if (group) group.ids.push(id);
      else groups.push({ ids: [id], patch });
    }
    for (const { ids, patch } of groups) update(ids, patch, change.id);
    return groups.length > 0;
  }

  function add(row: Row, { at }: { at?: number | undefined } = {}): string {
    const from = at === undefined ? Number.POSITIVE_INFINITY : Math.max(0, at);
    return make("add", [idOf(row)], {
      rows: [row],
      before: [
        shown()
          .slice(from, from + NEAR)
          .map(idOf),
      ],
    });
  }

  /** What the rows have now in the fields of a patch. Without those that are gone. */
  function hadOf(ids: readonly string[], patch: Partial<Row>) {
    const rows = new Map(shown().map((row) => [idOf(row), row]));
    const had = new Map<string, Partial<Row>>();
    for (const id of ids) {
      const row = rows.get(id);
      if (row) had.set(id, pick(row, namesOf(patch)));
    }
    return had;
  }

  function update(asked: string | readonly string[], patch: Partial<Row>, undoes?: string): string {
    const had = hadOf(listOf(asked), patch);
    return make("update", [...had.keys()], { patch, had, undoes });
  }

  function remove(asked: string | readonly string[]): string {
    const wanted = new Set(listOf(asked));
    const rows: Row[] = [];
    const before: (readonly string[])[] = [];
    let after: readonly string[] = [];
    // From the end, to know the next rows that stay.
    for (const row of [...shown()].reverse()) {
      const id = idOf(row);
      if (wanted.has(id)) {
        rows.unshift(row);
        before.unshift(after);
      } else after = [id, ...after.slice(0, NEAR - 1)];
    }
    return make("remove", rows.map(idOf), { rows, before });
  }

  function undo(changeId: string): boolean {
    const change = made.find(({ id }) => id === changeId);
    if (!change) return false;
    made = made.filter((each) => each !== change);
    const { status, kind, ids } = change;

    if (status === "queued" || status === "failed") {
      changes = changes.filter(
        (each) =>
          each !== change &&
          // Without the row there is nothing to change in it.
          !(kind === "add" && each.status === "queued" && each.ids.every((id) => ids.includes(id))),
      );
      report(change, "undone");
      send();
      return kind === "add" || shown().some((row) => ids.includes(idOf(row)));
    }

    if (status === "sending" && kind !== "update") {
      // Whether the server has it isn't known, and its opposite can't be sent on a guess: a row that is
      // still there would be added twice, and a new one has no id yet. So it waits for the answer.
      change.undone = true;
      if (kind === "add") {
        changes = changes.filter(
          (each) => each.status !== "queued" || !each.ids.every((id) => ids.includes(id)),
        );
      }
      report(change, "undone");
      return true;
    }

    // The opposite of an update can be sent in any case. Its place is behind the update's own.
    const reversed = reverse(change);
    if (!reversed) return false;
    if (status === "sending") {
      change.undone = true;
      change.signal?.abort();
    } else changes = changes.filter((each) => each !== change);
    tell();
    return true;
  }

  const refused = (id: string) => {
    const now = currentId(id);
    return changes.filter(({ status, ids }) => status === "failed" && ids.includes(now));
  };

  function retry(id: string) {
    const again = refused(id);
    if (again.length === 0) return;
    for (const change of again) {
      change.status = "queued";
      change.error = undefined;
      if (change.kind === "add") continue;
      if (change.patch) change.had = hadOf(change.ids, change.patch);
      // It is the last word now. An added row keeps its place, before what was changed in it.
      changes = [...changes.filter((each) => each !== change), change];
    }
    for (const change of again) report(change, "pending");
    send();
  }

  function dismiss(id: string) {
    const now = currentId(id);
    const gone = new Set<string>();
    for (const change of refused(id)) {
      if (change.kind === "add") for (const each of change.ids) gone.add(each);
      change.ids = change.ids.filter((each) => each !== now);
    }
    changes = changes.filter(
      ({ ids, status }) =>
        ids.length > 0 && !(status === "queued" && ids.every((x) => gone.has(x))),
    );
    tell();
  }

  return {
    set: (next: UseRecordsOptions<Row>) => {
      latest = next;
    },
    /** Forgets what the server's rows have in them now. */
    tidy: () => {
      changes = unfinished(latest.rows);
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    version: () => version,
    lastChange: () => lastChange,
    draw: (rows: readonly Row[]) => draw(rows, unfinished(rows)),
    actions: {
      add,
      update: (ids: string | readonly string[], patch: Partial<Row>) => update(ids, patch),
      remove,
      undo,
      retry,
      dismiss,
      currentId,
      keyOf: (id: string) => first.get(id) ?? id,
      isPending: (id: string) => {
        const now = currentId(id);
        return changes.some(
          ({ status, ids }) => (status === "queued" || status === "sending") && ids.includes(now),
        );
      },
      errorOf: (id: string) => refused(id).at(-1)?.error,
    },
  };
}

/**
 * Lays people's changes over the server's rows: they show at once, each is sent, and one that is refused
 * is put back alone. A refetch leaves what is still on its way, and `undo` reverses one change.
 */
export function useRecords<Row>(options: UseRecordsOptions<Row>): RecordsModel<Row> {
  const [records] = useState(() => createRecords(options));
  const version = useSyncExternalStore(records.subscribe, records.version, records.version);
  // Before all other effects, whose code may change a row.
  useInsertionEffect(() => {
    records.set(options);
    records.tidy();
  });

  const { rows: base } = options;
  // biome-ignore lint/correctness/useExhaustiveDependencies: `version` says that the changes are others.
  const rows = useMemo(() => records.draw(base), [records, base, version]);
  return { ...records.actions, rows, lastChange: records.lastChange() };
}
