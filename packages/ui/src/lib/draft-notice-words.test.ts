import { describe, expect, it } from "vitest";
import { draftNoticeWords, draftTime, stampOf } from "./draft-notice-words.js";

const at = { locale: "en-GB", timeZone: "UTC", now: "2026-05-07T10:00:00Z" };

describe("draft notice words", () => {
  it("writes the day of a near draft and the date of an older one", () => {
    expect(draftTime("2026-05-05T14:20:00Z", at)).toBe("Tuesday, 14:20");
    expect(draftTime("2026-03-02T08:00:00Z", at)).toBe("2 Mar, 8:00");
  });

  it("writes the year of another one, and no day of the week for a time that is far ahead", () => {
    expect(draftTime("2024-03-02T08:00:00Z", at)).toBe("2 Mar 2024, 8:00");
    expect(draftTime("2025-12-31T23:30:00Z", { ...at, timeZone: "Asia/Tokyo" })).toBe(
      "1 Jan, 8:30",
    );
    // A clock of a server that is a little ahead is not worth a word.
    expect(draftTime("2026-05-07T10:01:00Z", at)).toBe("Thursday, 10:01");
    expect(draftTime("2026-06-20T08:00:00Z", at)).toBe("20 Jun, 8:00");
  });

  it("doesn't fall over a now that can't be read", () => {
    expect(draftTime("2026-03-02T08:00:00Z", { ...at, now: "soon" })).toMatch(/2 Mar.*, 8:00/);
  });

  it("gives back a time that can't be read", () => {
    expect(stampOf("soon")).toBeNull();
    expect(draftTime("soon", at)).toBe("soon");
    // Seconds taken for milliseconds twice over: no calendar goes that far.
    expect(draftTime(1e20, at)).toBe("100000000000000000000");
    expect(draftTime(-1e14, at)).toBe("-100000000000000");
  });

  it("counts one change and several", () => {
    expect(draftNoticeWords.changes(1)).toBe("1 change");
    expect(draftNoticeWords.changes(3)).toBe("3 changes");
  });
});
