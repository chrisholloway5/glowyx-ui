import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "newsletter-topics", show: "block" };

test("chooses by a press on the row, and not by one on its link", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show);
  const kitchen = page.getByRole("checkbox", { name: /^Kitchen/ });
  await page.getByRole("link", { name: "Read the one on beans" }).click();
  await expect(page).toHaveURL(/#letter-kitchen$/);
  await expect(kitchen).not.toBeChecked();
  await page.getByText("One thing to cook from what is cheap that week.").click();
  await expect(kitchen).toBeChecked();
  await expect(page.getByText("1 letter, 4 emails in four weeks.")).toBeVisible();
});

test("keeps the sum in sight on a phone, and no letter with the focus under it", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 560 });
  await openPiece(page, show);
  const sum = page.getByText(/mails? in four weeks\.$/);
  await expect(page.getByText("Nothing chosen yet.")).not.toBeInViewport();
  await page.getByRole("checkbox", { name: /^The Sunday letter/ }).click();
  await expect(sum).toBeInViewport({ ratio: 1 });
  for (const name of [/^Kitchen/, /^Harbour news/, /^Puzzles/, /^Corrections/]) {
    const box = page.getByRole("checkbox", { name });
    await box.focus();
    const [bottom, top] = await Promise.all([
      box.evaluate((element) => element.getBoundingClientRect().bottom),
      sum.evaluate((element) => element.getBoundingClientRect().top),
    ]);
    expect(bottom, `${name}`).toBeLessThanOrEqual(top);
  }
});

test("hides no link with the focus under the sum, at any size of text", {
  tag: "@engines",
}, async ({ page }) => {
  const links = page.getByRole("link").filter({ hasText: /^(Read|Try)/ });
  const sum = page.getByText(/mails? in four weeks, and one whenever/);
  for (const [width, height, text] of [
    [390, 560, 100],
    [768, 700, 100],
    [390, 844, 200],
  ] as const) {
    await page.setViewportSize({ width, height });
    await openPiece(page, show, { props: { chosen: ["sunday", "corrections"] } });
    await page.addStyleTag({ content: `html { font-size: ${text}% }` });
    await expect(sum).toBeVisible();
    for (let at = 0; at < 5; at++) {
      const link = links.nth(at);
      await link.focus();
      const [bottom, top] = await Promise.all([
        link.evaluate((element) => element.getBoundingClientRect().bottom),
        sum.evaluate((element) => element.getBoundingClientRect().top),
      ]);
      expect(bottom, `${width}, ${text} %, ${at}`).toBeLessThanOrEqual(top);
    }
  }
});

test("lets the sum pass by with the page where the window is low", async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await openPiece(page, show, { props: { chosen: ["sunday"] } });
  await page.getByRole("checkbox", { name: /^Kitchen/ }).scrollIntoViewIfNeeded();
  await expect(page.getByText("1 letter, 1 email in four weeks.")).not.toBeInViewport();
});

test("leads back to the letters for a press with nothing chosen", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await openPiece(page, show);
  await page.getByRole("button", { name: "Send me these" }).click();
  await expect(page.getByText("Choose at least one letter first.")).toBeInViewport();
  await expect(page.getByRole("checkbox", { name: /^The Sunday letter/ })).toBeFocused();
  await expect(page.getByText("Enter your email address.")).toHaveCount(0);
});

test("is never wider than the page, whoever's letters they are", async ({ page }) => {
  for (const props of [{}, { email: "ines@example.com", chosen: ["sunday", "harbour"] }]) {
    await openPiece(page, show, { props });
    for (const width of [320, 390, 768, 1024, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      const content = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(content, `${width}`).toBeLessThanOrEqual(width);
    }
  }
});
