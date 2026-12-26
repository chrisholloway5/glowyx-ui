import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("allergen-filter");
const engines = { tag: "@engines" };

const chip = (page: Page, name: string) => page.getByRole("checkbox", { name, exact: true });
const dishes = (page: Page) =>
  page.locator("[data-dish]").evaluateAll((all) => all.map((each) => each.dataset.dish));
const placesOf = (all: Locator) =>
  all.evaluateAll((each) =>
    each.map((element) => {
      const { x, y } = element.getBoundingClientRect();
      return [Math.round(x), Math.round(y)];
    }),
  );

test(
  "no chip moves with a choice, and Clear leads back to the first",
  engines,
  async ({ page }) => {
    await open(page, "Page");
    const all = page.getByRole("checkbox");
    const before = await placesOf(all);
    const clear = page.getByRole("button", { name: "Clear" });
    await expect(clear).toBeHidden();
    await chip(page, "Milk").focus();
    await page.keyboard.press("Space");
    expect(await placesOf(all)).toEqual(before);
    // Traces count, and what isn't stated doesn't fit.
    expect(await dishes(page)).toEqual(["Salad"]);
    await expect(
      page.getByText("1 of 4 dishes fits, and 3 are hidden. 1 doesn't say"),
    ).toBeVisible();
    await clear.focus();
    await page.keyboard.press("Enter");
    await expect(chip(page, "Gluten")).toBeFocused();
    await expect(clear).toBeHidden();
    expect(await dishes(page)).toEqual(["Risotto", "Trout", "Salad", "Cake"]);
  },
);

test("the choice is there again after a visit, and nothing is left once it is empty", {
  tag: "@engines",
}, async ({ page }) => {
  const stored = () => page.evaluate(() => JSON.stringify(localStorage));
  await open(page, "Kept");
  await chip(page, "Fish").click();
  await chip(page, "Halal").click();
  await expect.poll(stored).toContain("halal");
  await open(page, "Kept");
  await expect(chip(page, "Fish")).toBeChecked();
  await expect(chip(page, "Halal")).toBeChecked();
  await expect.poll(() => dishes(page)).toEqual(["Salad"]);
  await page.getByRole("button", { name: "Clear" }).click();
  await expect.poll(stored).toBe("{}");
});

test("a form gets nothing of it, and Enter on a chip doesn't send it", async ({ page }) => {
  await open(page, "Page");
  await chip(page, "Milk").click();
  await page.keyboard.press("Enter");
  expect(page.url()).toContain("/Page");
  const sent = await page
    .locator("form")
    .evaluate((form: HTMLFormElement) => [...new FormData(form).keys()]);
  expect(sent).toEqual([]);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`long and foreign names fit into 220 pixels, ${dir}`, engines, async ({ page }) => {
    await open(page, "Narrow", { dir });
    const out = await page.locator("#narrow").evaluate((box) => {
      const room = box.getBoundingClientRect();
      return [...box.querySelectorAll<HTMLElement>("*")]
        .filter((each) => !each.closest(".sr-only, input, svg"))
        .filter((each) => {
          const { left, right, width } = each.getBoundingClientRect();
          return width > 0 && (left < room.left - 1 || right > room.right + 1);
        })
        .map((each) => `${each.tagName} ${each.dataset.slot}`);
    });
    expect(out).toEqual([]);
  });
}

test("a longer word on the button doesn't run into the title", async ({ page }) => {
  for (const dir of ["ltr", "rtl"] as const) {
    await open(page, "German", { dir });
    const title = await page.getByText("Das lasse ich beim Essen weg").boundingBox();
    const clear = await page.getByRole("button", { name: "Zurücksetzen" }).boundingBox();
    if (!title || !clear) throw new Error("One of them isn't there.");
    const gap =
      dir === "ltr" ? clear.x - (title.x + title.width) : title.x - (clear.x + clear.width);
    expect(gap, dir).toBeGreaterThanOrEqual(0);
  }
});

test("nothing moves when the page wakes up", async ({ page }) => {
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await open(page, "Page", { hydrate: "never" });
    const before = await placesOf(page.locator("[data-slot]"));
    await open(page, "Page");
    expect(await placesOf(page.locator("[data-slot]")), `${width}px`).toEqual(before);
  }
});
