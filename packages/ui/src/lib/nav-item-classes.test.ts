import { cn } from "cn";
import { describe, expect, it } from "vitest";
import { isCurrentPath, navItemClasses } from "./nav-item-classes.js";

const looks = (["soft", "line", "plain"] as const).flatMap((variant) =>
  (["sm", "md", "lg"] as const).flatMap((size) =>
    [false, true].map((collapsed) => ({ variant, size, collapsed })),
  ),
);

describe("navItemClasses", () => {
  // The raw string on a link of the caller's own must look as it does in Nav List, which runs it through cn.
  it.each(looks)("$variant $size, collapsed $collapsed: no class that cn would drop", (look) => {
    const raw = navItemClasses(look).split(" ").sort();
    expect(cn(navItemClasses(look)).split(" ").sort()).toEqual(raw);
  });

  it("marks a row of the caller's own as ours", () => {
    expect(navItemClasses().split(" ")[0]).toBe("glowyx");
    expect(navItemClasses()).toBe(
      navItemClasses({ variant: "soft", size: "md", collapsed: false }),
    );
  });

  it.each(looks)("$variant $size, collapsed $collapsed: grows with its text", (look) => {
    const classes = navItemClasses(look).split(" ");
    expect(classes.filter((name) => /^(h|size)-/.test(name))).toEqual([]);
    expect(classes).toContain("pointer-coarse:min-h-11");
  });

  const current = "[&[aria-current]:not([aria-current=false])]:";

  it.each(looks)(
    "$variant $size, collapsed $collapsed: colour isn't all that tells the current row",
    (look) => {
      const classes = navItemClasses(look).split(" ");
      const marked = classes.includes(`${current}before:opacity-100`);
      const heavier = classes.some((name) => name.startsWith(`${current}font-`));
      expect(marked || (heavier && !look.collapsed)).toBe(true);
      expect(classes).toContain(`forced-colors:${current}bg-[Highlight]`);
      expect(classes).toContain(`forced-colors:${current}text-[HighlightText]`);
    },
  );
});

describe("isCurrentPath", () => {
  it.each([
    ["/team", "/team", true],
    ["/team", "/team/3", true],
    ["/team", "/teams", false],
    ["/team/3", "/team", false],
    ["/", "/", true],
    ["/", "/team", false],
  ])("%s on %s: %s", (href, path, is) => {
    expect(isCurrentPath(href, path)).toBe(is);
  });

  it("wants the same page with exact", () => {
    expect(isCurrentPath("/team", "/team", "exact")).toBe(true);
    expect(isCurrentPath("/team", "/team/3", "exact")).toBe(false);
  });

  it.each([
    ["/team/", "/team"],
    ["/team", "/team/"],
    ["/team?sort=name", "/team/3?page=2"],
    ["/team#people", "/team"],
    ["/?from=mail", "/"],
    ["/café", "/caf%C3%A9/menu"],
  ])("makes no difference between %s and %s", (href, path) => {
    expect(isCurrentPath(href, path)).toBe(true);
  });

  it("is never current without a page to compare", () => {
    expect(isCurrentPath("#people", "/team")).toBe(false);
    expect(isCurrentPath("?page=2", "/team")).toBe(false);
    expect(isCurrentPath("/team", null)).toBe(false);
    expect(isCurrentPath("/team", undefined)).toBe(false);
    expect(isCurrentPath("https://example.com/team", "/team")).toBe(false);
    // Not an address that can be decoded, and no reason to throw.
    expect(isCurrentPath("/100%", "/100%")).toBe(true);
  });
});
