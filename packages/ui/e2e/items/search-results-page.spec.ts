import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "search-results-page", show: "block" };
const field = (page: Page) => page.getByRole("searchbox", { name: "What are you looking for?" });
const heading = (page: Page) => page.getByRole("heading", { level: 2 });
const asked = (page: Page, name: string) => new URL(page.url()).searchParams.get(name);

test("the words, the kind and the page stand in the address, and Back brings them again", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  await field(page).fill("waste");
  await expect(heading(page)).toHaveText(/for “waste”$/);
  await expect.poll(() => asked(page, "q")).toBe("waste");
  await field(page).fill("bins");
  await expect(heading(page)).toHaveText("34 results for “bins”");
  // The sample's own words are the default, which an address never has.
  await expect.poll(() => asked(page, "q")).toBeNull();

  await page.getByRole("radio", { name: /Help/ }).click();
  await expect(heading(page)).toHaveText("10 results for “bins”");
  await page.getByRole("radio", { name: /Everything/ }).click();
  await page.getByRole("link", { name: "Page 3" }).click();
  await expect(page.getByText("Prices for business bins")).toBeVisible();
  expect(asked(page, "page")).toBe("3");
  await expect(heading(page)).toBeFocused();
  await expect(heading(page)).toBeInViewport({ ratio: 1 });

  await page.goBack();
  await expect(page.getByText("Best answer")).toBeVisible();
  await page.goBack();
  await expect(heading(page)).toHaveText("10 results for “bins”");
  expect(asked(page, "kind")).toBe("help");
  await page.goForward();
  await expect(heading(page)).toHaveText("34 results for “bins”");
});

test("other words that Back brings stand in the field too", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  await field(page).fill("bims");
  await expect(heading(page)).toHaveText("Nothing found for “bims”");
  await expect.poll(() => asked(page, "q")).toBe("bims");
  await page.getByRole("link", { name: "bins", exact: true }).click();
  await expect(heading(page)).toHaveText("34 results for “bins”");
  await expect(field(page)).toHaveValue("bins");
  await page.goBack();
  await expect(field(page)).toHaveValue("bims");
  await expect(heading(page)).toHaveText("Nothing found for “bims”");
});

test("the field keeps the focus while people type", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPiece(page, show);
  await field(page).fill("");
  await expect(heading(page)).toHaveText("Pages that many people look for");
  await field(page).pressSequentially("pizza", { delay: 60 });
  await expect(heading(page)).toHaveText("1 result for “pizza”");
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue("pizza");
  // It is said once they have stopped.
  await expect(page.locator("[data-slot=announcer]").filter({ hasText: "1 result" })).toHaveCount(
    1,
  );
});

test("nobody who types is taken to the heading by a page asked for before", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  await expect(heading(page)).toHaveText("34 results for “bins”");
  // The page that is open already: there is nothing to go to.
  await page.getByRole("link", { name: "Page 1" }).click();
  await field(page).fill("pizza");
  await expect(heading(page)).toHaveText("1 result for “pizza”");
  await expect(field(page)).toBeFocused();
});

test("nothing old comes back when the words are taken away", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  await expect(heading(page)).toHaveText("34 results for “bins”");
  await field(page).fill("");
  await expect(heading(page)).toHaveText("Pages that many people look for");
  await field(page).fill("p");
  await expect(heading(page)).not.toHaveText(/bins/);
});

test("on a phone the field stays on top, and covers what goes by below it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await openPiece(page, show);
  await page.evaluate(() => window.scrollTo(0, 900));
  await expect.poll(async () => (await field(page).boundingBox())?.y ?? 99).toBeLessThan(20);
  await expect(field(page)).toBeInViewport({ ratio: 1 });
  const covered = await field(page).evaluate((input) => {
    const { left, right, top, bottom } = input.getBoundingClientRect();
    const bar = input.closest("search");
    const spots = [left + 4, (left + right) / 2, right - 4];
    return spots.every((x) =>
      [top + 2, bottom - 2, bottom + 6].every((y) =>
        bar?.contains(document.elementFromPoint(x, y)),
      ),
    );
  });
  expect(covered).toBe(true);
  // A page of results begins below it.
  await page.getByRole("link", { name: "Page 2" }).click();
  await expect(heading(page)).toBeFocused();
  await expect
    .poll(async () => {
      const bar = await page.locator("search").boundingBox();
      const title = await heading(page).boundingBox();
      return (title?.y ?? 0) - (bar?.y ?? 0) - (bar?.height ?? 0);
    })
    .toBeGreaterThanOrEqual(0);
  // On a wide window it goes along with the page.
  await page.setViewportSize({ width: 1280, height: 700 });
  await openPiece(page, show);
  await page.evaluate(() => window.scrollTo(0, 900));
  await expect(field(page)).not.toBeInViewport();
});

test("the path of a result shows where there is room, and never on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  const path = page.getByRole("article").nth(1).locator("bdi");
  await expect(path).toHaveText(/waste\s*›\s*days/);
  await expect(path).toBeVisible();
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(path).toBeHidden();
});
