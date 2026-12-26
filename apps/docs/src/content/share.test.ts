import { describe, expect, it } from "vitest";
import { items } from "../lists/items.ts";
import { isDrawn } from "./kinds.ts";
import { sharedPieces } from "./share.ts";

const shared = sharedPieces(items);
const drawn = shared.filter(isDrawn);

describe("the pieces with a share image of their own", () => {
  it("are all templates and sections and at most 200 drawn pieces, each once", () => {
    expect(new Set(shared.map(({ id }) => id)).size).toBe(shared.length);
    expect(shared.length - drawn.length).toBe(
      items.filter(({ kind }) => kind === "block" || kind === "template").length,
    );
    expect(drawn.length).toBe(Math.min(200, items.filter(isDrawn).length));
  });

  it("begin with what most others are built with", () => {
    expect(drawn.slice(0, 5).map(({ id }) => id)).toContain("button");
  });
});
