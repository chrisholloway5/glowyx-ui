import { describe, expect, it } from "vitest";
import { muteStripWords, muteWindowWords } from "./mute-window-words.js";

describe("muteWindowWords", () => {
  it.each([
    [30, "30 min"],
    [240, "4 h"],
    [1440, "1 day"],
    [4320, "3 days"],
    [100, "1 h 40 min"],
    [1500, "1 day 1 h"],
  ])("names %i minutes %s", (minutes, name) => {
    expect(muteWindowWords.lengthName(minutes)).toBe(name);
  });

  it("counts one as one", () => {
    expect(muteWindowWords.tooLong("1")).toBe("At most 1 hour");
    expect(muteWindowWords.tooLong("72")).toBe("At most 72 hours");
    expect(muteWindowWords.preview("1", "0")).toContain("quiet 1 alarm, 0 of");
    expect(muteWindowWords.preview("14", "1")).toContain("quiet 14 alarms, 1 of");
  });

  it("says until when", () => {
    expect(muteStripWords.running("23:00")).toBe("Quiet until 23:00");
  });
});
