import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("journey-card");
const engines = { tag: "@engines" };

const boxes = (page: Page) =>
  page.locator("[data-slot^=journey-card]").evaluateAll((all) =>
    all.map((each) => {
      const { x, y, width, height } = each.getBoundingClientRect();
      return [x, y, width, height].map(Math.round);
    }),
  );

test("choosing one moves nothing, and the button says it", engines, async ({ page }) => {
  await open(page, "List");
  const button = page.locator("#card-2").getByRole("button").first();
  await expect(button).toHaveAccessibleName("Choose");
  await expect(button).toHaveAccessibleDescription(
    "Vienna to Hamburg, 21:10 to 08:25 the next day, 11 hours 15 minutes, 1 change",
  );
  const before = await boxes(page);
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAccessibleName("Chosen");
  await expect(button).toBeFocused();
  expect(await boxes(page)).toEqual(before);
  await page.locator("#card-3").getByRole("button").first().click();
  await expect(button).toHaveAccessibleName("Choose");
});

test("the legs open by a key, and the focus stays", engines, async ({ page }) => {
  await open(page, "List");
  const details = page.locator("#card-1").getByRole("button", { name: "Details" });
  await details.focus();
  await page.keyboard.press("Space");
  await expect(details).toHaveAttribute("aria-expanded", "true");
  await expect(details).toBeFocused();
  await expect(page.locator("#card-1").getByRole("listitem")).toHaveCount(3);
  await expect(page.getByText("Change in Linz, 25 minutes")).toBeVisible();
  await page.keyboard.press("Space");
  await expect(page.locator("#card-1").getByRole("listitem")).toHaveCount(0);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`late times and long names fit into 220 pixels, ${dir}`, engines, async ({ page }) => {
    await open(page, "Narrow", { dir });
    // Of the fonts that are on most computers, the one with the widest letters.
    await page.addStyleTag({ content: "body{font-family:Verdana,'DejaVu Sans',sans-serif}" });
    const out = await page.locator("#narrow").evaluate((box) => {
      const room = box.getBoundingClientRect();
      return [...box.querySelectorAll<HTMLElement>("*")]
        .filter((each) => !each.closest(".sr-only, svg"))
        .filter((each) => {
          const { left, right, width } = each.getBoundingClientRect();
          return width > 0 && (left < room.left - 1 || right > room.right + 1);
        })
        .map((each) => `${each.tagName} ${each.dataset.slot}`);
    });
    expect(out).toEqual([]);
    // The two large times don't run into each other.
    const gaps = await page.locator("[data-slot=journey-card-summary]").evaluateAll((all) =>
      all.map((summary) => {
        const [one, two] = ["leaves", "arrives"].map((end) =>
          summary
            .querySelector(`[data-slot=journey-card-${end}] [data-slot=journey-card-clock]`)
            ?.getBoundingClientRect(),
        );
        return one && two ? Math.max(two.left - one.right, one.left - two.right) : -1;
      }),
    );
    for (const gap of gaps) expect(gap).toBeGreaterThan(0);
  });
}

test("a day and a place stand under their time from right to left, too", async ({ page }) => {
  for (const dir of ["ltr", "rtl"] as const) {
    await open(page, "Days", { dir });
    // Where the letters begin, and not their boxes, which can be wider.
    const starts = await page.locator("[data-slot=journey-card-leaves]").evaluate((end, dir) => {
      const edge = (slot: string) => {
        const range = document.createRange();
        range.selectNodeContents(end.querySelector(`[data-slot=journey-card-${slot}]`) as Element);
        const { left, right } = range.getBoundingClientRect();
        return dir === "rtl" ? right : left;
      };
      return ["day", "expected", "place"].map(edge);
    }, dir);
    expect(Math.max(...starts) - Math.min(...starts), dir).toBeLessThan(2);
  }
});

test("nothing moves when the page wakes up", async ({ page }) => {
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await open(page, "List", { hydrate: "never" });
    const before = await boxes(page);
    await open(page, "List");
    expect(await boxes(page), `${width}px`).toEqual(before);
  }
});
