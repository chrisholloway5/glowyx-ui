import { describe, it } from "vitest";

describe("LogViewer", () => {
  it.todo("draws once for a hundred pushes in one frame");
  it.todo("keeps at most its limit and counts what was dropped");
  it.todo("reads ten formats of line");
  it.todo("shows terminal colours as text and never as elements");
  it.todo("keeps log text left to right");
  it.todo("filters by level and says how many lines are hidden");
  it.todo("searches what the filter leaves and steps from hit to hit");
  it.todo("stops following on scrolling up and End starts it again");
  it.todo("counts the lines that wait while paused");
  it.todo("folds an error of several lines into one entry");
  it.todo("cuts a line of 100,000 characters and offers all of it");
  it.todo("says only errors when live, at most one in five seconds");
  it.todo("asks for older lines once and says so");
});
