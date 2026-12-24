import { describe, expect, it } from "vitest";
import { type GroupByDateOptions, groupByDate } from "./conversation-list-groups.js";

interface Chat {
  title: string;
  at: string;
  pinned?: boolean;
}

const group = (chats: Chat[], options: Partial<GroupByDateOptions<Chat>> = {}) =>
  groupByDate(chats, {
    getDate: (chat) => chat.at,
    isPinned: (chat) => chat.pinned === true,
    now: "2026-12-24T12:00:00Z",
    locale: "en-US",
    timeZone: "UTC",
    ...options,
  }).map(({ label, items }) => [label, ...items.map(({ title }) => title)]);

describe("groupByDate", () => {
  it("has a heading for each stretch of time, and none that is empty", () => {
    const chats = [
      { title: "now", at: "2026-12-24T11:00:00Z" },
      { title: "last night", at: "2026-12-23T23:59:00Z" },
      { title: "7 days ago", at: "2026-12-17T09:00:00Z" },
      { title: "8 days ago", at: "2026-12-16T09:00:00Z" },
      { title: "30 days ago", at: "2026-11-24T09:00:00Z" },
      { title: "31 days ago", at: "2026-11-23T09:00:00Z" },
      { title: "last year", at: "2025-11-02T09:00:00Z" },
    ];
    expect(group(chats)).toEqual([
      ["Today", "now"],
      ["Yesterday", "last night"],
      ["Previous 7 days", "7 days ago"],
      ["Previous 30 days", "8 days ago", "30 days ago"],
      ["November", "31 days ago"],
      ["November 2025", "last year"],
    ]);
    expect(group([])).toEqual([]);
  });

  it("puts pinned ones on top in their own order, and the newest day first in the rest", () => {
    const chats = [
      { title: "old", at: "2026-10-01T09:00:00Z" },
      { title: "pinned, old", at: "2025-01-01T09:00:00Z", pinned: true },
      { title: "first today", at: "2026-12-24T08:00:00Z" },
      { title: "pinned, new", at: "2026-12-24T09:00:00Z", pinned: true },
      { title: "second today", at: "2026-12-24T09:00:00Z" },
    ];
    expect(group(chats)).toEqual([
      ["Pinned", "pinned, old", "pinned, new"],
      ["Today", "first today", "second today"],
      ["October", "old"],
    ]);
  });

  it("counts by midnight in the given zone", () => {
    const chats = [{ title: "late", at: "2026-12-24T04:30:00Z" }];
    const now = "2026-12-24T05:30:00Z";
    expect(group(chats, { now })).toEqual([["Today", "late"]]);
    // 23:30 and 00:30 in New York.
    expect(group(chats, { now, timeZone: "America/New_York" })).toEqual([["Yesterday", "late"]]);
  });

  it("counts days and not 24 hours when the clocks change", () => {
    // Berlin, 25 October 2026 has 25 hours: 24.5 hours before its last half hour is still that day.
    const chats = [
      { title: "after midnight", at: "2026-10-24T22:10:00Z" },
      { title: "before midnight", at: "2026-10-24T21:50:00Z" },
    ];
    expect(group(chats, { now: "2026-10-25T22:40:00Z", timeZone: "Europe/Berlin" })).toEqual([
      ["Today", "after midnight"],
      ["Yesterday", "before midnight"],
    ]);
  });

  it("knows only months while the time isn't known", () => {
    const chats = [
      { title: "a", at: "2026-12-24T11:00:00Z" },
      { title: "b", at: "2026-11-23T09:00:00Z" },
    ];
    expect(group(chats, { now: null })).toEqual([
      ["December 2026", "a"],
      ["November 2026", "b"],
    ]);
  });

  it("takes a clock that is ahead for today, and an item without a date last", () => {
    const chats = [
      { title: "no date", at: "" },
      { title: "tomorrow", at: "2026-12-25T01:00:00Z" },
    ];
    expect(group(chats, { labels: { undated: "Earlier" } })).toEqual([
      ["Today", "tomorrow"],
      ["Earlier", "no date"],
    ]);
  });
});
