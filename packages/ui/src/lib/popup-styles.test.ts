import { cn } from "cn";
import { describe, expect, it } from "vitest";
import { dialogClasses } from "./dialog-frame.js";
import { popupClasses } from "./popup-styles.js";

/** The shadow classes among these. */
const shadows = (classes: string) => classes.split(" ").filter((name) => /^shadow/.test(name));

describe("the classes that read --popup-shadow and --overlay", () => {
  // Without the `shadow:` hint the class merger can't tell that ours is a shadow, and keeps both.
  it("give way to a shadow of the user's own", () => {
    expect(shadows(popupClasses.surface)).toHaveLength(1);
    for (const own of ["shadow-none", "shadow-lg"]) {
      expect(shadows(cn(popupClasses.surface, own))).toEqual([own]);
      expect(shadows(cn(dialogClasses.popup, own))).toEqual([own]);
    }
  });

  it("give way to a backdrop colour of the user's own", () => {
    const merged = cn(dialogClasses.backdrop, "bg-black/40").split(" ");
    expect(merged.filter((name) => name.startsWith("bg-"))).toEqual(["bg-black/40"]);
  });
});
