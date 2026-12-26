import { describe, expect, it } from "vitest";
import { findPieces } from "../find-pieces.ts";
import { type IconList, iconRow, iconRows, lettersBetween, suggestions } from "./rows.ts";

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

describe("the rows of all icons", () => {
  const list: IconList = [
    [
      "files",
      [
        ["file-minus", "File with minus"],
        ["folder", "Folder"],
      ],
    ],
    ["interface", [["trash", "Trash"]]],
  ];
  const tags = { "file-minus": ["delete"], folder: ["directory"], trash: ["delete", "bin"] };

  it("have the plain thing first among those that fit equally well", () => {
    expect(findPieces(iconRows(list, tags), "delete").map(([id]) => id)).toEqual([
      "trash",
      "file-minus",
    ]);
  });

  it("find names before the tags are here", () => {
    expect(findPieces(iconRows(list), "delete")).toEqual([]);
    expect(findPieces(iconRows(list), "minus").map(([id]) => id)).toEqual(["file-minus"]);
  });

  it("are made once, so that they are made ready for a search once", () => {
    expect(iconRows(list, tags)).toBe(iconRows(list, tags));
    expect(iconRows(list, { ...tags })).not.toBe(iconRows(list, tags));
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
