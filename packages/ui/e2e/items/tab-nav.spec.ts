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

test("a page narrower than the button stays in the menu until it has room", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const nav = page.getByRole("navigation", { name: "two" });
  const box = page.getByTestId("box");
  const setWidth = (width: number) =>
    box.evaluate((el, width) => {
      el.style.width = `${width}px`;
    }, width);
  for (const width of [240, 200, 160, 120, 180]) {
    await setWidth(width);
    await expect(nav.getByRole("button", { name: "More, 1 page" })).toBeVisible();
    await expect(nav.getByRole("link")).toHaveText(["A page with quite a long name"]);
  }
  await setWidth(800);
  await expect(nav.getByRole("link")).toHaveCount(2);
});

test("links that share the width come back from the menu", async ({ page }) => {
  await open(page);
  const nav = page.getByRole("navigation", { name: "full" });
  const box = page.getByTestId("box");
  await box.evaluate((el) => {
    el.style.width = "400px";
  });
  await expect(nav.getByRole("button")).toBeVisible();
  await box.evaluate((el) => {
    el.style.width = "800px";
  });
  await expect(nav.getByRole("link")).toHaveCount(7);
  const last = await nav.getByRole("link").last().boundingBox();
  const around = await nav.boundingBox();
  expect((last?.x ?? 0) + (last?.width ?? 0)).toBeCloseTo(
    (around?.x ?? 0) + (around?.width ?? 0),
    0,
  );
});
