import { describe, expect, it } from "vitest";
import { muteStripWords, muteWindowWords } from "./mute-window-words.js";

describe("muteWindowWords", () => {
  it.each([
    [30, "30 min"],
    [240, "4 h"],
    [1440, "1 day"],
    [4320, "3 days"],
  ])("names %i minutes %s", (minutes, name) => {
    expect(muteWindowWords.lengthName(minutes)).toBe(name);
  });

  it("says until when", () => {
    expect(muteStripWords.running("23:00")).toBe("Quiet until 23:00");
  });
});
