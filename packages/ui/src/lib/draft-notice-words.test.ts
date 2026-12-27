import { describe, expect, it } from "vitest";
import { draftNoticeWords, draftTime, stampOf } from "./draft-notice-words.js";

const at = { locale: "en-GB", timeZone: "UTC", now: "2026-05-07T10:00:00Z" };

describe("draft notice words", () => {
  it("writes the day of a near draft and the date of an older one", () => {
    expect(draftTime("2026-05-05T14:20:00Z", at)).toBe("Tuesday, 14:20");
    expect(draftTime("2026-03-02T08:00:00Z", at)).toBe("2 Mar, 8:00");
  });

  it("gives back a time that can't be read", () => {
    expect(stampOf("soon")).toBeNull();
    expect(draftTime("soon", at)).toBe("soon");
  });

  it("counts one change and several", () => {
    expect(draftNoticeWords.changes(1)).toBe("1 change");
    expect(draftNoticeWords.changes(3)).toBe("3 changes");
  });
});
