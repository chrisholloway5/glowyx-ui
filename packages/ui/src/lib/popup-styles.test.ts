import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cn } from "cn";
import { describe, expect, it } from "vitest";
import { dialogClasses } from "./dialog-frame.js";
import { popupClasses } from "./popup-styles.js";

/** The shadow classes among these. */
const shadows = (classes: string) => classes.split(" ").filter((name) => /^shadow/.test(name));

describe("the classes that read --popup-shadow and --overlay", () => {
  it("fall back to the light values, for a copied component without our tokens", () => {
    const css = readFileSync(join(import.meta.dirname, "..", "styles", "tokens.css"), "utf8");
    const light = (token: string) =>
      new RegExp(`--${token}: ([^;]+);`).exec(css)?.[1]?.replaceAll(" ", "_");
    expect(dialogClasses.backdrop).toContain(`bg-[var(--overlay,${light("overlay")})]`);
    expect(shadows(popupClasses.surface)).toEqual([
      `shadow-[shadow:var(--popup-shadow,${light("popup-shadow")})]`,
    ]);
  });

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
