import { describe, expect, it } from "vitest";
import { drawingRows } from "../../../../../scripts/docs/assets/search.ts";
import { findPieces } from "../find-pieces.ts";
import { findIcons } from "./find-icons.ts";
import { queries } from "./queries.ts";

const rows = drawingRows();
const FIRST = 3;

describe("the finder of icons", () => {
  it.each(Object.entries(queries))("has for %j one of %s among the first", (typed, wanted) => {
    const first = findIcons(rows, typed).slice(0, FIRST);
    const ids = first.map(([id]) => id);
    expect(
      ids.filter((id) => wanted.split(" ").includes(id)),
      ids.join(),
    ).not.toEqual([]);
  });

  it("takes a word such as button for a name first, and else leaves it out", () => {
    const ids = (typed: string) => findIcons(rows, typed).map(([id]) => id);
    expect(ids("play button")).toEqual(ids("play"));
    expect(ids("svg file")[0]).toBe("file-svg");
    expect(ids("svg")).toEqual(findPieces(rows, "svg").map(([id]) => id));
    expect(findIcons(rows, "")).toBe(rows);
  });
});
