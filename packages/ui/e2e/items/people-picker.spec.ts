import { expect, test } from "@playwright/test";
import { brokenWords, itemPage } from "./page.js";

const { open } = itemPage("people-picker");
const everywhere = { tag: "@engines" };

test(
  "opens a team with the arrows, both ways round, and posts ids",
  everywhere,
  async ({ page }) => {
    await open(page, "Several");
    await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
    const field = page.getByRole("combobox", { name: "Reviewers" });
    await field.click();
    await expect(page.getByRole("option")).toHaveCount(3);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("option")).toHaveCount(4);
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("option")).toHaveCount(3);
    await field.evaluate((element) => element.setAttribute("dir", "rtl"));
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("option")).toHaveCount(4);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect
      .poll(() =>
        page
          .getByTestId("form")
          .evaluate((form: HTMLFormElement) => new FormData(form).getAll("who")),
      )
      .toEqual(["ana"]);
  },
);

test("keeps long names inside a screen of 320 px", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Several");
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await page.getByRole("combobox", { name: "Reviewers" }).click();
  await page.getByRole("option", { name: /Konstantinopoulos/ }).click();
  await expect(page.locator("[data-slot=multi-select-chip]")).toHaveCount(1);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(over).toBeLessThanOrEqual(0);
});

test("can be read in a narrow field on a phone with large text", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 1000 });
  await open(page, "Several");
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  // The font is one with the same widths everywhere.
  await page.addStyleTag({
    content:
      "html{font-size:200%}body *{font-family:Arial,sans-serif}[data-testid=form]{width:130px}",
  });
  await page.getByRole("combobox", { name: "Reviewers" }).click();
  const ben = page.getByRole("option", { name: /Ben/ }).locator("[data-slot=people-picker-text]");
  await expect(ben).toBeVisible();
  expect(await brokenWords(ben)).toEqual([]);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(over).toBeLessThanOrEqual(0);
});

test(
  "loads the next page when its end comes, and not all of them",
  everywhere,
  async ({ page }) => {
    await open(page, "Pages");
    await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
    await page.getByRole("combobox", { name: "Reviewers" }).click();
    const options = page.getByRole("option");
    await expect(options).toHaveCount(20);
    // Long enough for a page that nobody asked for.
    await page.waitForTimeout(300);
    await expect(options).toHaveCount(20);
    await options.last().scrollIntoViewIfNeeded();
    await expect(options).toHaveCount(40);
    await options.last().scrollIntoViewIfNeeded();
    await expect(options).toHaveCount(60);
    await expect(options.last()).toContainText("Team 2");
  },
);
