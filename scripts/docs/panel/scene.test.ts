import { describe, expect, it } from "vitest";
import { panelOf } from "./scene.ts";

const sceneOf = (id: string) => panelOf(id)?.scene;

describe("what a panel draws", () => {
  it("is the usage where that has more to change than the first example", () => {
    expect(sceneOf("button")).toBe("usage");
  });

  it("is never a usage with a picture that only the reader has", () => {
    for (const id of ["expanding-card", "photo-collage", "presence", "product-card"])
      expect(sceneOf(id)).toMatch(new RegExp(`^${id}-`));
  });
});
