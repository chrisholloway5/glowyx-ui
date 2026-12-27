import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "ai-chat", show: "block" };

const list = (page: Page) => page.getByRole("navigation", { name: "Conversations" });
const talk = (page: Page) => page.getByRole("log");
const box = (page: Page) => page.getByRole("textbox", { name: "Your question" });
const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const scrolled = (page: Page) => talk(page).evaluate((log) => Math.round(log.scrollTop));
/** How far the conversation can be scrolled at the most. */
const furthest = (page: Page) => talk(page).evaluate((log) => log.scrollHeight - log.clientHeight);

const text = (words: string) => [{ type: "text", text: words }];
/** Long enough to be still on its way while a test does something. */
const long = Array.from({ length: 60 }, (_, at) => `Line ${at + 1} has a few words.`).join("\n\n");
const sample = {
  intro: "Written beforehand.\n\n",
  answers: [{ when: ["long"], title: "A long one", parts: text(long) }],
  otherwise: text("Yes."),
  chats: [],
};
const loaves = Array.from({ length: 9 }, (_, at) => `Loaf ${at + 1} is fresh.`).join(" ");

test("the answer and what it stands on stand side by side where there is room", async ({
  page,
}) => {
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    await openPiece(page, show);
    const answer = talk(page).getByRole("article").last();
    const about = answer.getByRole("group", { name: "About this answer" });
    const words = answer.getByText("Five to seven days, in paper");
    const [left, right] = [await words.boundingBox(), await about.boundingBox()];
    const isBeside = (right?.x ?? 0) >= (left?.x ?? 0) + (left?.width ?? 0);
    expect(isBeside, `${width} px`).toBe(width >= 1440);
    await expect(box(page), `${width} px`).toBeInViewport({ ratio: 1 });
    await expect(list(page), `${width} px`).toBeVisible({ visible: width >= 768 });
    expect(await sideways(page), `${width} px`).toBeLessThanOrEqual(0);
  }
});

test("a phone goes from the conversation to the list and into another one", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show);
  await page.getByRole("button", { name: "Conversations" }).click();
  await expect(list(page)).toBeVisible();
  await expect(box(page)).toBeHidden();
  await list(page)
    .getByRole("button", { name: /^Names for a loaf/ })
    .click();
  await expect(page.getByRole("heading", { name: "Names for a loaf with seeds" })).toBeFocused();
  await expect(talk(page)).toContainText("You stopped this answer");
});

test("the view stays where somebody reads, while the answer goes on", async ({ page }) => {
  await openPiece(page, show, { props: { sample, previews: {} } });
  await box(page).fill("A long one, please");
  await box(page).press("Enter");
  // By what has come, not by a line or a time: an answer comes slower on a slow machine.
  await expect(talk(page)).toContainText("Line 2 ");
  await expect.poll(() => furthest(page)).toBeGreaterThan(400);
  await talk(page).hover();
  await page.mouse.wheel(0, 4000);
  await page.waitForTimeout(300);
  await page.mouse.wheel(0, -300);
  await page.waitForTimeout(400);
  const before = await scrolled(page);
  expect(before).toBeGreaterThan(0);
  const whole = await furthest(page);
  await expect.poll(() => furthest(page)).toBeGreaterThan(whole + 200);
  expect(Math.abs((await scrolled(page)) - before)).toBeLessThanOrEqual(1);
  await expect(page.getByRole("button", { name: "Go to the latest answer" })).toBeVisible();
});

test("an answer is stopped in the middle, keeps its words, and goes on", async ({ page }) => {
  await openPiece(page, show, { props: { sample, previews: {} } });
  await box(page).fill("A long one, please");
  await box(page).press("Enter");
  await expect(talk(page)).toContainText("Line 2 ");
  await page.getByRole("button", { name: "Stop the answer" }).click();
  await expect(talk(page)).toContainText("You stopped this answer");
  // Words that had come already are still drawn.
  await page.waitForTimeout(800);
  const words = await talk(page).getByRole("article").last().textContent();
  await page.waitForTimeout(300);
  expect(await talk(page).getByRole("article").last().textContent()).toBe(words);
  await page.getByRole("button", { name: "Go on" }).click();
  await expect(talk(page)).not.toContainText("You stopped this answer");
  await expect(talk(page)).toContainText("Line 12 ");
});

test("a screen reader is told of the answer, and not each word of it", async ({ page }) => {
  await openPiece(page, show, {
    props: { sample: { ...sample, otherwise: text(loaves) }, previews: {} },
  });
  await page.evaluate(() => {
    const said: string[] = [];
    Object.assign(window, { said });
    new MutationObserver((changes) => {
      for (const { target } of changes) {
        const live = (target instanceof Element ? target : target.parentElement)?.closest(
          "[aria-live=polite], [aria-live=assertive], [role=status], [role=alert]",
        );
        const words = live?.textContent?.trim();
        if (words && said.at(-1) !== words) said.push(words);
      }
    }).observe(document.body, { childList: true, characterData: true, subtree: true });
  });
  await box(page).fill("Are they fresh?");
  await box(page).press("Enter");
  const said = () =>
    page.evaluate(() => (window as unknown as { said: string[] }).said.join(" | "));
  await expect.poll(said).toContain("The answer is complete");
  expect(await said()).toContain("The answer has begun");
  expect(await said()).not.toContain("Loaf");
  await expect(talk(page)).toContainText("Loaf 9 is fresh.");
});

test("a question that is changed stays one press away, with its answer", async ({ page }) => {
  await openPiece(page, show, { props: { sample, previews: {} } });
  await box(page).fill("First?");
  await box(page).press("Enter");
  await expect(page.getByRole("button", { name: "Copy the answer" })).toBeVisible();
  await page.getByRole("button", { name: "Change the question" }).click();
  await page.getByRole("textbox", { name: "Change the question" }).fill("Second?");
  await page.keyboard.press("Enter");
  await expect(talk(page)).toContainText("Second?");
  await expect(talk(page)).not.toContainText("First?");
  await expect(page.getByRole("button", { name: "Copy the answer" })).toBeVisible();
  await page.getByRole("button", { name: "The way you asked it before" }).click();
  await expect(talk(page)).toContainText("First?");
  await expect(talk(page)).toContainText("Yes.");
});

test("the first Tab leads past a hundred conversations into the box", async ({
  page,
  browserName,
}) => {
  const chats = Array.from({ length: 100 }, (_, at) => ({
    id: `chat-${at}`,
    title: "Flour order",
    updatedAt: Date.parse("2026-06-18T05:00:00Z") - at * 40_000_000,
    messages: [],
  }));
  await openPiece(page, show, { props: { sample: { ...sample, chats }, previews: {} } });
  const link = page.getByRole("link", { name: "Skip to your question" });
  // Safari's Tab passes by links unless one asks it not to.
  if (browserName === "webkit") await link.focus();
  else await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(box(page)).toBeFocused();
});

test("a file that is too large is refused in words, and one that can be read goes along", async ({
  page,
}) => {
  await openPiece(page, show, {
    props: { sample, previews: {}, files: { accept: ".txt", maxSize: 2000, maxFiles: 2 } },
  });
  const file = (name: string, size: number) => ({
    name,
    mimeType: "text/plain",
    buffer: Buffer.alloc(size, "a"),
  });
  const input = page.locator("input[type=file]").first();
  await input.setInputFiles([file("all-orders.txt", 4000), file("order.txt", 40)]);
  await expect(
    page.getByText("all-orders.txt is too large. A file may have 2 kB at most."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Take order.txt out" })).toBeVisible();
  await box(page).fill("What is in it?");
  await box(page).press("Enter");
  await expect(talk(page).getByText("order.txt")).toBeVisible();
  await expect(page.getByRole("button", { name: "Take order.txt out" })).toBeHidden();
});

test("a deleted conversation comes back with Undo, for as long as one likes", async ({ page }) => {
  await openPiece(page, show);
  const row = list(page).getByRole("button", { name: /^Names for a loaf/ });
  await row.hover();
  await page.getByRole("button", { name: "Options for Names for a loaf with seeds" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect(row).toBeHidden();
  await expect(page.getByRole("status").getByText(/^“?Names for a loaf/)).toBeAttached();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(row).toBeVisible();
  await expect(page.locator("body")).not.toBeFocused();
  await expect(talk(page)).toContainText("You stopped this answer");
});

test("the keyboard keeps its place when what was pressed goes away", async ({ page }) => {
  await openPiece(page, show, { props: { sample, previews: {} } });
  const button = (name: string) => page.getByRole("button", { name });
  const inTalk = () =>
    talk(page).evaluate(
      (log) => log !== document.activeElement && log.contains(document.activeElement),
    );
  await box(page).fill("First?");
  await box(page).press("Enter");
  await button("Answer once more").press("Enter");
  await expect(box(page)).toBeFocused();
  await expect(talk(page)).toContainText("2 / 2");
  await expect(box(page)).toBeFocused();

  // Both arrows change what is around them, and stay where they are.
  await button("The answer before").press("Enter");
  await expect(talk(page)).toContainText("1 / 2");
  expect(await inTalk()).toBe(true);
  await button("The next answer").press("Enter");
  await expect(talk(page)).toContainText("2 / 2");
  expect(await inTalk()).toBe(true);

  await button("Change the question").press("Enter");
  await page.getByRole("textbox", { name: "Change the question" }).fill("Second?");
  await page.keyboard.press("Enter");
  await expect(button("Copy the answer")).toBeVisible();
  await expect(page.locator("body")).not.toBeFocused();
  await button("The way you asked it before").press("Enter");
  await expect(talk(page)).toContainText("First?");
  expect(await inTalk()).toBe(true);
});
