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

  it("have all charts and effects among them, then what most others are built with", () => {
    const looks = items.filter(({ kind }) => kind === "chart" || kind === "effect");
    expect(new Set(drawn.slice(0, looks.length))).toEqual(new Set(looks));
    expect(drawn.slice(looks.length, looks.length + 5).map(({ id }) => id)).toContain("button");
  });
});
