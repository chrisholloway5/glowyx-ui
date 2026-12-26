import { describe, expect, it } from "vitest";
import { readingLine } from "./scroll-story-line.js";

describe("readingLine", () => {
  it("is where it was asked to be for most of the page", () => {
    expect(readingLine(0.5, 600, 0, 2000)).toBe(300);
    expect(readingLine(0.5, 600, 1700, 2000)).toBe(300);
    expect(readingLine(0.25, 600, 900, 2000)).toBe(150);
  });

  it("goes down to the lower edge at the end", () => {
    expect(readingLine(0.5, 600, 1850, 2000)).toBe(450);
    expect(readingLine(0.5, 600, 2000, 2000)).toBe(600);
    // Safari counts on while it springs back.
    expect(readingLine(0.5, 600, 2050, 2000)).toBe(600);
  });

  it("begins where it should on a page that hardly scrolls", () => {
    expect(readingLine(0.5, 600, 0, 100)).toBe(300);
    expect(readingLine(0.5, 600, 50, 100)).toBe(450);
    expect(readingLine(0.5, 600, 100, 100)).toBe(600);
  });

  it("stays where nothing scrolls, and at the lower edge", () => {
    expect(readingLine(0.5, 600, 0, 0)).toBe(300);
    expect(readingLine(1, 600, 10, 100)).toBe(600);
  });
});
