import { describe, expect, it } from "vitest";
import { findPieces } from "../find-pieces.ts";
import { iconRow, lettersBetween, suggestions } from "./rows.ts";

const rows = [
  iconRow(["calendar", "Calendar"], "Time", ["date", "month", "schedule"]),
  iconRow(["trash", "Trash"], "Interface", ["delete", "bin", "remove"]),
  iconRow(["file-check", "File with tick"], "Files", ["approved", "done"]),
  iconRow(["car", "Car", 1], "Transport", ["vehicle", "drive"]),
];
const found = (query: string) => findPieces(rows, query).map(([id]) => id);

describe("an icon's row", () => {
  it("is found by its title, its id, its tags and its category", () => {
    expect(found("calendar")).toEqual(["calendar"]);
    expect(found("file check")).toEqual(["file-check"]);
    expect(found("remove")).toEqual(["trash"]);
    expect(found("transport")).toEqual(["car"]);
  });
});

describe("suggestions", () => {
  it("count letters that are wrong, missing, too many or swapped", () => {
    expect(lettersBetween("calendar", "calendar")).toBe(0);
    expect(lettersBetween("calender", "calendar")).toBe(1);
    expect(lettersBetween("trsah", "trash")).toBe(1);
    expect(lettersBetween("bin", "")).toBe(3);
  });

  it("put a word right that no icon has", () => {
    expect(suggestions(rows, "calender")).toEqual(["calendar"]);
    expect(suggestions(rows, "Trahs")).toEqual(["trash"]);
    expect(suggestions(rows, "file aproved")).toEqual(["file approved"]);
  });

  it("offer the words one by one when no icon has them all", () => {
    expect(suggestions(rows, "delete calendar")).toEqual(["delete", "calendar"]);
    expect(suggestions(rows, "calendar xylophone")).toEqual(["calendar"]);
  });

  it("offer nothing where nothing is near", () => {
    expect(suggestions(rows, "xylophone")).toEqual([]);
    expect(suggestions(rows, "!")).toEqual([]);
  });
});
