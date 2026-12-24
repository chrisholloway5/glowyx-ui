import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/tab-nav.fixture");

for (const dir of ["ltr", "rtl"] as const) {
  test(`the current link is in view and the page stays where it is, ${dir}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, { dir });
    await page.getByTestId("box").evaluate((box) => {
      box.style.width = "260px";
    });
    const nav = page.getByRole("navigation", { name: "scroll" });
    const row = nav.locator("ul");
    await nav
      .getByRole("link", { name: "Overview" })
      .evaluate((link) => (link as HTMLElement).click());
    await nav
      .getByRole("link", { name: "Settings" })
      .evaluate((link) => (link as HTMLElement).click());
    await expect
      .poll(async () => {
        const [link, box] = [
          await nav.getByRole("link", { name: "Settings" }).boundingBox(),
          await nav.boundingBox(),
        ];
        if (!link || !box) return false;
        return link.x >= box.x - 1 && link.x + link.width <= box.x + box.width + 1;
      })
      .toBe(true);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await expect(row).toBeVisible();
  });
}

test("the menu holds what has no room, and never the current page", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await page.getByTestId("box").evaluate((box) => {
    box.style.width = "320px";
  });
  const nav = page.getByRole("navigation", { name: "menu" });
  const more = nav.getByRole("button");
  await expect(more).toBeVisible();
  await expect(nav.getByRole("link", { name: "Settings" })).toBeVisible();
  await more.click();
  await page.getByRole("menuitem", { name: "Billing" }).click();
  const billing = nav.getByRole("link", { name: "Billing" });
  await expect(billing).toBeVisible();
  await expect(billing).toHaveAttribute("aria-current", "page");
  const box = await nav.boundingBox();
  const last = await more.boundingBox();
  expect((last?.x ?? 0) + (last?.width ?? 0)).toBeLessThanOrEqual((box?.x ?? 0) + 321);
});

test("a click with Ctrl opens the page in a new tab", async ({ page, context }) => {
  await page.goto("about:blank");
  await open(page);
  const other = context.waitForEvent("page");
  await page
    .getByRole("navigation", { name: "scroll" })
    .getByRole("link", { name: "Files" })
    .click({ modifiers: ["ControlOrMeta"] });
  await other;
  await expect(page.locator("a[aria-current=page]").first()).toHaveText("Settings");
});
