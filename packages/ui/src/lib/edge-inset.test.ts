import { describe, expect, it } from "vitest";
import { edgeInsetStyle } from "./edge-inset.js";

describe("edgeInsetStyle", () => {
  it("stays clear of the bars, of one that sticks for a while, or of the strip the phone keeps", () => {
    expect(edgeInsetStyle("bottom")).toEqual({
      bottom:
        "max(var(--glowyx-inset-bottom, 0px), var(--glowyx-covered-bottom, 0px), env(safe-area-inset-bottom, 0px))",
    });
    expect(edgeInsetStyle("top")).toEqual({
      top: "max(var(--glowyx-inset-top, 0px), env(safe-area-inset-top, 0px))",
    });
  });
});
