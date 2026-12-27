import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "ai-start", show: "block" };

const box = (page: Page) => page.getByRole("textbox", { name: "Your question" });
const selected = (page: Page) =>
  box(page).evaluate((field) => {
    const { value, selectionStart, selectionEnd } = field as HTMLTextAreaElement;
    return value.slice(selectionStart, selectionEnd);
  });
const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test("nothing scrolls sideways, and the box is in sight at once", async ({ page }) => {
  for (const width of [320, 390, 768, 1024, 1920]) {
    await page.setViewportSize({ width, height: 700 });
    await openPiece(page, show);
    await expect(box(page), `${width} px`).toBeInViewport({ ratio: 1 });
    // On a phone its keyboard would cover half of the page before anybody has read it.
    await expect(box(page), `${width} px`).not.toBeFocused();
    expect(await sideways(page), `${width} px`).toBeLessThanOrEqual(0);
  }
});

test("a sentence is finished with the keyboard, blank by blank", async ({ page }) => {
  await openPiece(page, show);
  await page.getByRole("tab", { name: "Write" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Plan" })).toHaveAttribute("aria-selected", "true");
  const sentence = page.getByRole("button", { name: /^Plan a reading hour/ });
  await sentence.focus();
  await page.keyboard.press("Enter");
  await expect(box(page)).toBeFocused();
  expect(await selected(page)).toBe("[number]");
  await page.keyboard.type("12");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status").filter({ hasText: "is still to fill in" })).toBeVisible();
  expect(await selected(page)).toBe("[age]");
  await page.keyboard.type("6 to 8");
  await expect(box(page)).toHaveValue("Plan a reading hour for 12 children aged 6 to 8.");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("log")).toContainText(
    "Plan a reading hour for 12 children aged 6 to 8.",
  );
});

test("after the first question the box stands at the foot, with the focus and what is typed", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show);
  const before = await box(page).boundingBox();
  await box(page).fill("Is the library open on Monday?");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("log")).toContainText("Written by a model");
  await page.keyboard.type("And on Tuesday?");
  await expect(box(page)).toHaveValue("And on Tuesday?");
  const after = await box(page).boundingBox();
  expect(after?.y ?? 0).toBeGreaterThan((before?.y ?? 0) + 200);
  await expect(page.getByRole("log")).toContainText("its answer comes here.");
});

test("a limit counts down, holds questions back, and then lets them through", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-06-18T10:30:00Z") });
  const until = Date.parse("2026-06-18T10:31:30Z");
  await openPiece(page, show, {
    props: { trouble: { kind: "limit", title: "Too many questions", until } },
  });
  // Not by its words alone: they are read out from an element of their own as well.
  const title = page.locator("[data-slot=chat-notice-title]", { hasText: "Too many questions" });
  await expect(title).toBeVisible();
  await expect(page.getByText(/2 min left/)).toBeVisible();
  await box(page).fill("Is it?");
  await page.keyboard.press("Enter");
  await expect(box(page)).toHaveValue("Is it?");
  await page.clock.runFor(95_000);
  await expect(title).toBeHidden();
  await box(page).press("Enter");
  await page.clock.runFor(1000);
  await expect(page.getByRole("log")).toContainText("Is it?");
});
