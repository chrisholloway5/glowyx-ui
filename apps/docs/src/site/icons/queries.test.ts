import { describe, expect, it } from "vitest";
import { drawingRows } from "../../../../../scripts/docs/assets/search.ts";
import { findPieces } from "../find-pieces.ts";
import { queries } from "./queries.ts";

const rows = drawingRows();
const FIRST = 3;

describe("the finder of icons", () => {
  it.each(Object.entries(queries))("has for %j one of %s among the first", (typed, wanted) => {
    const first = findPieces(rows, typed).slice(0, FIRST);
    const ids = first.map(([id]) => id);
    expect(
      ids.filter((id) => wanted.split(" ").includes(id)),
      ids.join(),
    ).not.toEqual([]);
  });
});
