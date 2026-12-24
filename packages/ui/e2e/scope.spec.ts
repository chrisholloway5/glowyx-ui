import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

const open = fixture("scope");

/** Every element with a class that styles.css defines and nothing to mark it as ours, by the part it is in. */
function strays(page: Page) {
  return page.evaluate(() => {
    const defined = new Set<string>();
    const collect = (rules: CSSRuleList) => {
      for (const rule of rules) {
        if (rule instanceof CSSStyleRule) {
          for (const [, name] of rule.selectorText.matchAll(
            /\.((?:\\[0-9a-f]{1,6} |\\.|[\w-])+)/g,
          )) {
            if (name) defined.add(name);
          }
        }
        if ("cssRules" in rule) collect(rule.cssRules as CSSRuleList);
      }
    };
    // The page has no other sheet with a class: the ones the effects bring define none.
    for (const sheet of document.styleSheets) collect(sheet.cssRules);
    if (defined.size < 300) throw new Error(`Found only ${defined.size} classes in styles.css`);

    return Array.from(document.querySelectorAll("body *"))
      .filter((el) => !el.matches("[data-slot], .glowyx"))
      .flatMap((el) => {
        // The browser writes a selector's class as CSS.escape does.
        const ours = Array.from(el.classList).filter((name) => defined.has(CSS.escape(name)));
        if (ours.length === 0) return [];
        const part = el.closest("[data-slot]")?.getAttribute("data-slot") ?? "the page";
        return [`${el.localName} in ${part}: ${ours.join(" ")}`];
      });
  });
}

// styles.css can keep its utilities off the rest of the page only if each of our elements is marked:
// with a data-slot, or with the class glowyx, as the effects, buttonVariants() and toggleVariants() do.
test("everything drawn with a class of ours is marked as ours", async ({ page }) => {
  await open(page);
  const source = readFileSync(join(import.meta.dirname, "fixture", "scope.tsx"), "utf8");
  const components = await page.evaluate(
    () => (window as unknown as { components: string[] }).components,
  );
  expect(
    components.filter((name) => !new RegExp(`<ui\\.${name}\\b`).test(source)),
    "components the fixture leaves out",
  ).toEqual([]);

  await expect(page.locator("[data-slot=avatar-image]")).toBeVisible();
  await expect(page.locator("[data-slot=scroll-area-thumb]")).toHaveCount(2);
  expect.soft(await strays(page), "the page").toEqual([]);

  for (const chart of ["line-chart", "bar-chart"]) {
    await page.locator(`[data-slot=${chart}-cursor]`).focus();
    await expect(page.locator(`[data-slot=${chart}-tooltip]`)).toBeVisible();
    expect.soft(await strays(page), `the ${chart}'s tooltip`).toEqual([]);
  }

  await page.getByRole("button", { name: "Open every popup" }).click();
  for (const popup of [
    "alert-dialog-content",
    "dialog-content",
    "drawer-content",
    "menu-sub-trigger",
    "context-menu-content",
    "popover-content",
    "preview-card-content",
    "select-item-indicator",
    "combobox-item-indicator",
    "tooltip-content",
  ]) {
    await expect(page.locator(`[data-slot=${popup}]`), popup).toHaveCount(1);
  }
  await expect(page.locator("[data-slot=menu-content]"), "a menu and its submenu").toHaveCount(2);
  await expect(page.locator("[data-slot=toast]")).toHaveCount(3);
  expect.soft(await strays(page), "the popups").toEqual([]);
});
