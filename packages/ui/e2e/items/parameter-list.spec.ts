import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("parameter-list");

const row = (page: Page, id: string) => page.locator(`[id="${id}"]`);
const left = async (page: Page, id: string, part: string) => {
  const box = await row(page, id).locator(`> [data-slot=${part}]`).first().boundingBox();
  return Math.round(box?.x ?? Number.NaN);
};

test("fields line up with what they stand in", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await open(page, "Open");
  const ids = ["order-delivery", "order-delivery.carrier", "order-delivery.address.postcode"];
  const types = await Promise.all(ids.map((id) => left(page, id, "parameter-kind")));
  expect(new Set(types).size).toBe(1);
  const texts = await Promise.all(
    ["order-status", ...ids.slice(1)].map((id) => left(page, id, "parameter-text")),
  );
  expect(new Set(texts).size).toBe(1);
  expect(texts[0]).toBeGreaterThan(types[0] ?? 0);
  const terms = await Promise.all(ids.map((id) => left(page, id, "parameter-term")));
  expect(terms[0]).toBeLessThan(terms[1] ?? 0);
  expect(terms[1]).toBeLessThan(terms[2] ?? 0);
});

test("a narrow list has the meaning below the name", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 500, height: 800 });
  await open(page, "Open");
  expect(await left(page, "order-status", "parameter-text")).toBe(
    await left(page, "order-status", "parameter-term"),
  );
});

test("a union breaks between its parts", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, "Open");
  const heights = await row(page, "order-status")
    .locator("[data-slot=parameter-type-part]")
    .evaluateAll((all) => all.map((one) => Math.round(one.getBoundingClientRect().height)));
  expect(new Set(heights).size).toBe(1);
});

test("nothing scrolls sideways, however long a word is", { tag: "@engines" }, async ({ page }) => {
  for (const width of [320, 700, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    for (const dir of ["ltr", "rtl"] as const) {
      await open(page, "Long", { dir });
      const { scrollWidth, clientWidth } = await page.evaluate(() => {
        const { scrollWidth, clientWidth } = document.documentElement;
        return { scrollWidth, clientWidth };
      });
      expect(scrollWidth, `${width} ${dir}`).toBeLessThanOrEqual(clientWidth);
    }
  }
});

test("an address opens what it leads into, and brings it into view", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Fields");
  const postcode = row(page, "order-delivery.address.postcode");
  await expect(postcode).toBeHidden();
  await page.evaluate(() => {
    location.hash = encodeURIComponent("order-delivery.address.postcode");
  });
  await expect(postcode).toBeVisible();
  await expect(postcode).toBeInViewport();
});

test("works without a script", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Fields", { hydrate: "never" });
  const summary = page.getByText("2 fields of delivery");
  await summary.focus();
  await page.keyboard.press("Enter");
  const carrier = row(page, "order-delivery.carrier");
  await expect(carrier).toBeVisible();
  // Its arrow points down, and that of what is still closed doesn't.
  const arrows = page.locator("[data-slot=parameter-details] > summary > svg");
  await expect(arrows.first()).toHaveCSS("rotate", "90deg");
  await expect(arrows.last()).toHaveCSS("rotate", "none");
  await carrier.getByRole("link", { name: "Link to delivery.carrier" }).focus();
  await expect(carrier.getByRole("link")).toHaveCSS("opacity", "1");
});
