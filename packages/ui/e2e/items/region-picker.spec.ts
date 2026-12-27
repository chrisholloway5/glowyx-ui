import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("region-picker");
const everywhere = { tag: "@engines" };
test.use({ viewport: { width: 700, height: 700 }, locale: "en-US" });

const button = (page: Page) => page.locator("[data-slot=region-picker-trigger]");
const popup = (page: Page) => page.getByRole("dialog");
const field = (page: Page, name: string) => page.getByRole("combobox", { name });
const said = (page: Page) => page.getByTestId("said");
const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("It has no box");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
};
const atRest = (part: Locator) =>
  part.evaluate((el) => Promise.all(el.getAnimations().map((each) => each.finished)));
const isTooWide = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

for (const scene of ["Fields", "InADialog"]) {
  test(
    `the keyboard sets all three and saves them once: ${scene}`,
    everywhere,
    async ({ page }) => {
      await open(page, scene);
      await button(page).focus();
      await page.keyboard.press("Enter");
      await expect(popup(page)).toBeVisible();
      await field(page, "Deliver to").focus();
      await page.keyboard.press("ControlOrMeta+a");
      await page.keyboard.type("deutschl");
      await expect(page.getByRole("option")).toHaveCount(1);
      await page.keyboard.press("Enter");
      await expect(field(page, "Deliver to")).toHaveValue("Germany");
      await expect(page.locator("[data-slot=region-picker-note]")).toHaveText(
        "Currency is now Euro.",
      );
      await field(page, "Language").focus();
      await page.keyboard.press("Enter");
      const languages = page.locator("[data-slot=select-list]");
      await expect(languages).toBeVisible();
      await page.keyboard.press("d");
      await page.keyboard.press("Enter");
      await expect(languages).toBeHidden();
      await expect(popup(page)).toBeVisible();
      await expect(said(page)).toHaveText("0 CH en CHF");
      await page.getByRole("button", { name: "Save" }).focus();
      await page.keyboard.press("Enter");
      await expect(popup(page)).toBeHidden();
      await expect(said(page)).toHaveText("1 DE de EUR");
      await expect(button(page)).toBeFocused();
      await expect(button(page)).toHaveAccessibleName("Region: Germany, German, Euro");
    },
  );
}

test("Escape closes a list first, then the popup, and forgets", everywhere, async ({ page }) => {
  await open(page, "Fields");
  await button(page).click();
  await field(page, "Deliver to").click();
  const countries = page.locator("[data-slot=combobox-list]");
  await expect(countries).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(countries).toBeHidden();
  await expect(popup(page)).toBeVisible();
  await expect(field(page, "Deliver to")).toHaveValue("Switzerland");
  await page.keyboard.press("Escape");
  await expect(popup(page)).toBeHidden();
  await expect(button(page)).toBeFocused();
  await expect(said(page)).toHaveText("0 CH en CHF");
});

test(
  "a currency alone is applied at once, by a press and by a key",
  everywhere,
  async ({ page }) => {
    await open(page, "One");
    await button(page).click();
    await page.getByRole("option", { name: "EUR Euro" }).click();
    await expect(popup(page)).toBeHidden();
    await expect(said(page)).toHaveText("1 CH en EUR");
    await expect(button(page)).toHaveAccessibleName("Currency: Euro");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("option", { selected: true })).toBeVisible();
    await page.keyboard.press("j");
    await page.keyboard.press("Enter");
    await expect(said(page)).toHaveText("2 CH en JPY");
  },
);

test(
  "it stays while it saves, keeps the focus, and says when that failed",
  everywhere,
  async ({ page }) => {
    // The shop's own error log takes what was refused.
    await page.addInitScript(() =>
      addEventListener("unhandledrejection", (event) => event.preventDefault()),
    );
    for (const scene of ["Fails", "FailsInADialog"]) {
      await open(page, scene);
      await button(page).click();
      await field(page, "Deliver to").fill("Germany");
      await page.keyboard.press("Enter");
      const save = popup(page).getByRole("button", { name: "Save" });
      await save.focus();
      await page.keyboard.press("Enter");
      await expect(field(page, "Deliver to")).toBeDisabled();
      await page.keyboard.press("Escape");
      await page.mouse.click(8, 690);
      await expect(popup(page), scene).toBeVisible();
      await expect(popup(page).getByRole("alert")).toHaveText("That wasn't saved. Try again.");
      await expect(field(page, "Deliver to")).toHaveValue("Germany");
      await page.keyboard.press("Escape");
      await expect(popup(page), scene).toBeHidden();
      await expect(button(page)).toHaveAccessibleName("Region: Switzerland, English, Swiss Franc");
      await expect(button(page)).toBeFocused();
    }
  },
);

test("the links are followed, and found by a name of their own", everywhere, async ({ page }) => {
  await open(page, "Shops");
  await button(page).click();
  await page.getByRole("searchbox", { name: "Find a country" }).fill("suisse");
  await expect(page.getByRole("link", { name: /Switzerland/ })).toBeVisible();
  await expect(popup(page).getByRole("link")).toHaveCount(1);
  await page.getByRole("link", { name: /Switzerland/ }).click();
  await expect(page).toHaveURL(/#CH$/);
  await expect(popup(page)).toBeHidden();
});

test(
  "the notice takes no focus, and a no holds for the next visit",
  everywhere,
  async ({ page }) => {
    await open(page, "Notice");
    const notice = page.getByRole("region", { name: "Suggested region" });
    await expect(notice).toBeVisible();
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe("BODY");
    await notice.getByRole("button", { name: "Stay here" }).click();
    await expect(notice).toBeHidden();
    await open(page, "Notice");
    await expect(button(page)).toBeVisible();
    await expect(notice).toBeHidden();
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  test(`everything has room at 320 px with large text: ${dir}`, everywhere, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    for (const scene of ["Fields", "InADialog", "One", "Shops", "InThePage", "Notice"]) {
      await open(page, scene, { dir });
      await page.addStyleTag({ content: "html{font-size:200%}" });
      expect(await isTooWide(page), scene).toBe(false);
      if (scene === "InThePage" || scene === "Notice") continue;
      await button(page).click();
      await expect(popup(page)).toBeVisible();
      await atRest(popup(page));
      const box = await boxOf(popup(page));
      expect(box.x, scene).toBeGreaterThanOrEqual(0);
      expect(box.right, scene).toBeLessThanOrEqual(320);
      const cut = await popup(page).evaluate((el) =>
        [...el.querySelectorAll("a, button, [role=option]")]
          .filter((each) => each.scrollWidth > each.clientWidth + 1)
          .map((each) => each.textContent),
      );
      expect(cut, scene).toEqual([]);
    }
  });
}

test("in the page the fields stand side by side where there is room", async ({ page }) => {
  await open(page, "InThePage");
  const fields = page.locator("[data-slot=field]");
  await expect(fields).toHaveCount(3);
  const tops = async () =>
    new Set(await Promise.all((await fields.all()).map(async (one) => (await boxOf(one)).y))).size;
  expect(await tops()).toBe(1);
  await page.setViewportSize({ width: 390, height: 700 });
  expect(await tops()).toBe(3);
});
