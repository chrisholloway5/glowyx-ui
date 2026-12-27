import { describe, expect, it, vi } from "vitest";
import {
  type ActivityEntry,
  type GroupActivitiesOptions,
  groupActivities,
} from "./activity-groups.js";

const ana = { name: "Ana Silva" };
const ben = { name: "Ben Okafor" };

let made = 0;
/** An entry on 24 December 2026 at a time in UTC. */
const at = (time: string, entry: Partial<ActivityEntry> = {}): ActivityEntry => ({
  id: `e${++made}`,
  actor: ana,
  action: "changed",
  target: { label: `File ${made}` },
  time: time.includes("-") ? time : `2026-12-24T${time}:00Z`,
  ...entry,
});

/** How many entries each line stands for, day by day. */
const sizes = (entries: ActivityEntry[], options: Partial<GroupActivitiesOptions> = {}) =>
  groupActivities(entries, { timeZone: "UTC", ...options }).map(({ date, runs }) => [
    date,
    runs.map((run) => run.entries.length),
  ]);

describe("merging", () => {
  it("merges the same action of the same person, each soon after the other", () => {
    const entries = [at("14:30"), at("14:20"), at("14:06"), at("13:50"), at("13:49")];
    // 16 minutes lie between the third and the fourth.
    expect(sizes(entries)).toEqual([["2026-12-24", [3, 2]]]);
    expect(sizes(entries, { within: 16 })).toEqual([["2026-12-24", [5]]]);
    expect(sizes(entries, { within: 0 })).toEqual([["2026-12-24", [1, 1, 1, 1, 1]]]);
    expect(sizes(entries, { merge: false })).toEqual([["2026-12-24", [1, 1, 1, 1, 1]]]);
    // The oldest first is as good.
    expect(sizes([...entries].reverse())).toEqual([["2026-12-24", [2, 3]]]);
  });

  it("keeps apart what somebody else did, and another action", () => {
    expect(
      sizes([
        at("14:30"),
        at("14:29", { actor: ben }),
        at("14:28"),
        at("14:27", { action: "removed" }),
        at("14:26", { action: "removed", tone: "error" }),
        at("14:25", { action: "removed", tone: "error", target: undefined }),
      ]),
    ).toEqual([["2026-12-24", [1, 1, 1, 1, 1, 1]]]);
  });

  it("tells two people of one name apart by their id or their page", () => {
    const [one, two] = [
      { ...ana, id: "1" },
      { ...ana, id: "2" },
    ];
    expect(sizes([at("14:30", { actor: one }), at("14:29", { actor: two })])[0]?.[1]).toEqual([
      1, 1,
    ]);
    expect(
      sizes([
        at("14:30", { actor: { ...ana, href: "/ana" } }),
        at("14:29", { actor: { ...ana, href: "/ana-2" } }),
      ])[0]?.[1],
    ).toEqual([1, 1]);
    expect(
      sizes([at("14:30", { actor: one }), at("14:29", { actor: { ...one } })])[0]?.[1],
    ).toEqual([2]);
  });

  it("merges what nobody did, however that is said", () => {
    expect(
      sizes([at("14:30", { actor: null }), at("14:29", { actor: undefined })])[0]?.[1],
    ).toEqual([2]);
  });

  it("never hides words, changes, or an action that isn't a text", () => {
    const words = { detail: "Looks good." };
    const changes = { changes: [{ field: "Status", to: "Paid" }] };
    expect(
      sizes([
        at("14:30"),
        at("14:29", words),
        at("14:28"),
        at("14:27", changes),
        at("14:26", { action: ["changed"] }),
        at("14:25", { action: ["changed"] }),
      ])[0]?.[1],
    ).toEqual([1, 1, 1, 1, 1, 1]);
    // Nothing in it is nothing.
    expect(
      sizes([at("14:30", { detail: "" }), at("14:29", { changes: [], detail: false })])[0]?.[1],
    ).toEqual([2]);
  });

  it("names a run by its oldest entry, so that it stays the same when a newer one joins", () => {
    const [new_, old, older] = [at("14:30"), at("14:25"), at("14:20")];
    const idOf = (entries: ActivityEntry[]) =>
      groupActivities(entries, { timeZone: "UTC" })[0]?.runs[0]?.id;
    expect(idOf([old, older])).toBe(older.id);
    expect(idOf([new_, old, older])).toBe(older.id);
    expect(idOf([older, old, new_])).toBe(older.id);
    expect(idOf([new_])).toBe(new_.id);
  });

  it("merges days without a time only within one day", () => {
    expect(
      sizes([at("2026-12-24"), at("2026-12-24"), at("2026-12-23"), at("2026-12-23T00:00:00Z")], {
        group: "none",
      }),
    ).toEqual([[null, [2, 1, 1]]]);
  });
});

describe("days", () => {
  const late = [at("2026-12-25T04:10:00Z"), at("2026-12-25T04:02:00Z"), at("2026-12-24T20:00:00Z")];

  it("cuts them in the zone, and never merges across midnight", () => {
    expect(sizes(late)).toEqual([
      ["2026-12-25", [2]],
      ["2026-12-24", [1]],
    ]);
    expect(sizes(late, { timeZone: "America/New_York" })).toEqual([["2026-12-24", [2, 1]]]);
    const midnight = [at("2026-12-25T00:04:00Z"), at("2026-12-24T23:58:00Z")];
    expect(sizes(midnight)).toEqual([
      ["2026-12-25", [1]],
      ["2026-12-24", [1]],
    ]);
    expect(sizes(midnight, { group: "none" })).toEqual([[null, [2]]]);
  });

  it("keeps the order of what it gets, takes each id once and leaves the list as it is", () => {
    const [a, b] = [at("14:30"), at("09:00", { actor: ben })];
    const entries = [a, b, a];
    const [day] = groupActivities(entries, { timeZone: "UTC" });
    expect(day?.runs.map((run) => run.entries)).toEqual([[a], [b]]);
    expect(entries).toHaveLength(3);
  });

  it("puts what has no readable time last, under no day, and says so", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(sizes([at("soon-ish"), at("14:30")])).toEqual([
      ["2026-12-24", [1]],
      [null, [1]],
    ]);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it("is empty for nothing", () => {
    expect(sizes([])).toEqual([]);
    expect(sizes([], { group: "none" })).toEqual([]);
  });

  it("takes a Date and milliseconds, and hands back the same entries with all that is in them", () => {
    const entries = [
      { ...at("14:30"), time: new Date("2026-12-24T14:30:00Z"), extra: 1 },
      { ...at("14:29"), time: Date.parse("2026-12-24T14:29:00Z"), extra: 2 },
    ];
    const [day] = groupActivities(entries, { timeZone: "UTC" });
    expect(day?.runs[0]?.entries.map(({ extra }) => extra)).toEqual([1, 2]);
    expect(day?.runs[0]?.entries[0]).toBe(entries[0]);
  });
});
