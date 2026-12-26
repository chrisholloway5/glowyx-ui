import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "questions-accordion", show: "block" };

test("opens an answer without moving what is above it, and closes none", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show);
  const questions = page.locator("section h3 button");
  const tops = () =>
    questions.evaluateAll((all) =>
      all.map((one) => Math.round(one.getBoundingClientRect().top + scrollY)),
    );
  await questions.nth(1).click();
  await expect(questions.nth(1)).toHaveAttribute("aria-expanded", "true");
  await questions.nth(4).scrollIntoViewIfNeeded();
  const before = await tops();
  const scrolled = await page.evaluate(() => scrollY);
  await questions.nth(4).click();
  // Its answer has all of its height once the next question stands still.
  await expect
    .poll(async () => {
      const once = (await tops())[5];
      await page.waitForTimeout(80);
      return once === (await tops())[5] && once !== before[5];
    })
    .toBe(true);
  expect((await tops()).slice(0, 5)).toEqual(before.slice(0, 5));
  expect(await page.evaluate(() => scrollY)).toBe(scrolled);
  await expect(page.getByRole("button", { expanded: true })).toHaveCount(2);
});

test("opens the question that the address names", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await openPiece(page, show);
  await page.evaluate(() => {
    location.hash = "on-the-evening";
  });
  const question = page.getByRole("button", { name: "Who helps us on the evening itself?" });
  await expect(question).toHaveAttribute("aria-expanded", "true");
  await expect(question).toBeFocused();
  await expect(question).toBeInViewport();
});

test("keeps the words of a question off its mark", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const question = "W".repeat(50);
  await openPiece(page, show, {
    props: { questions: ["a", "b"].map((id) => ({ id, question, answer: "Yes." })) },
  });
  const button = page.getByRole("button", { name: question }).first();
  const gap = await button.evaluate((one) => {
    const words = document.createRange();
    words.selectNodeContents(one.firstElementChild as Element);
    const mark = one.querySelector("svg") as SVGElement;
    return mark.getBoundingClientRect().left - words.getBoundingClientRect().right;
  });
  expect(gap).toBeGreaterThanOrEqual(8);
  expect((await button.boundingBox())?.height).toBeGreaterThanOrEqual(48);
});
