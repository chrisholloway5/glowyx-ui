import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./conversation.fixture.js";

const openPage = fixture("../items/conversation.fixture", "body{margin:0}");
const errors: string[] = [];

test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    // Firefox says so of every scrollbar that is drawn by a page, as Scroll Area's is.
    if (/scroll-linked positioning effect/.test(message.text())) return;
    if (["error", "warning"].includes(message.type())) errors.push(message.text());
  });
});
test.afterEach(() => expect(errors).toEqual([]));

/** `isLate` draws it as a server does, until `wake` is called. */
async function open(page: Page, scene: string, isLate = false) {
  await page.evaluate(
    (options) => {
      Object.assign(window, options);
    },
    { scene, isLate },
  );
  await openPage(page);
}

/** Without moving the focus or the pointer. */
const press = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).evaluate((el: HTMLElement) => el.click());
const log = (page: Page) => page.getByRole("log", { name: "Conversation" });
/** How far the end is below what is in view. */
const left = (page: Page) =>
  log(page).evaluate((el) => Math.round(el.scrollHeight - el.clientHeight - el.scrollTop));
/** How far a message is from the top of the view. */
const topOf = (message: Locator) =>
  message.evaluate((el) => {
    const view = el.closest("[role=log]") as HTMLElement;
    return el.getBoundingClientRect().top - view.getBoundingClientRect().top;
  });
const message = (page: Page, id: string) => page.locator(`[data-message-id="${id}"]`);
/** The first message that is in view, and where. */
const firstSeen = (page: Page) =>
  log(page).evaluate((view) => {
    const edge = view.getBoundingClientRect().top;
    const seen = [...view.querySelectorAll<HTMLElement>("[data-message-id]")].find(
      (el) => el.getBoundingClientRect().bottom > edge,
    );
    return {
      id: seen?.dataset.messageId ?? "",
      top: (seen?.getBoundingClientRect().top ?? 0) - edge,
    };
  });

test("follows the end while an answer grows, and not after a wheel upwards @engines", async ({
  page,
}) => {
  await open(page, "end");
  await expect.poll(() => left(page)).toBe(0);
  await press(page, "Begin");
  await press(page, "Write a lot");
  await expect(page.getByText("Well.")).toBeAttached();
  await expect.poll(() => left(page)).toBe(0);

  await log(page).hover();
  await page.mouse.wheel(0, -300);
  await expect(page.getByTestId("where")).toHaveText("away");
  await expect.poll(() => left(page)).toBe(300);
  const before = await firstSeen(page);
  await press(page, "Write a lot");
  await expect.poll(() => left(page)).toBeGreaterThan(400);
  expect(await firstSeen(page)).toEqual(before);
});

test("keeps the first visible message in place when ten older ones come @engines", async ({
  page,
}) => {
  await open(page, "end");
  await expect.poll(() => left(page)).toBe(0);
  await log(page).hover();
  await page.mouse.wheel(0, -500);
  await expect.poll(() => left(page)).toBe(500);
  const before = await firstSeen(page);
  await press(page, "Older");
  await expect(message(page, "m-10")).toBeAttached();
  await expect.poll(async () => Math.abs((await firstSeen(page)).top - before.top)).toBeLessThan(1);
  expect((await firstSeen(page)).id).toBe(before.id);
});

test("at the very start older messages don't move what one reads either @engines", async ({
  page,
}) => {
  await open(page, "end");
  await expect.poll(() => left(page)).toBe(0);
  await log(page).focus();
  await page.keyboard.press("Home");
  await expect.poll(() => log(page).evaluate((el) => el.scrollTop)).toBe(0);
  const before = await topOf(message(page, "m0"));
  await press(page, "Older");
  await expect(message(page, "m-10")).toBeAttached();
  await expect
    .poll(async () => Math.abs((await topOf(message(page, "m0"))) - before))
    .toBeLessThan(1);
});

test("something that folds above keeps what is read in place @engines", async ({ page }) => {
  await open(page, "end");
  await expect.poll(() => left(page)).toBe(0);
  // The end of message 5 is in view, and what folds in it isn't.
  const text = message(page, "m5").locator("p");
  await text.evaluate((el) => {
    const view = el.closest("[role=log]") as HTMLElement;
    view.scrollTop += el.getBoundingClientRect().top - view.getBoundingClientRect().top + 5;
  });
  await expect.poll(async () => Math.round(await topOf(text))).toBe(-5);
  await expect(page.getByTestId("where")).toHaveText("away");
  await press(page, "Fold");
  await expect(page.getByText("Thoughts")).toHaveCount(0);
  await expect.poll(async () => Math.round(await topOf(text))).toBe(-5);
  await press(page, "Fold");
  await expect(page.getByText("Thoughts")).toHaveCount(1);
  await expect.poll(async () => Math.round(await topOf(text))).toBe(-5);
});

test("a question moves to the top, and its answer fills the room below it @engines", async ({
  page,
}) => {
  await open(page, "turn");
  await expect.poll(() => left(page)).toBe(0);
  await press(page, "Ask");
  const question = page.getByText("New question 20").locator("xpath=ancestor::article");
  await expect.poll(async () => Math.round(await topOf(question))).toBe(16);
  const room = () =>
    page
      .locator("[data-slot=conversation-content]")
      .evaluate((el) => Number.parseFloat(getComputedStyle(el).marginBottom));
  const first = await room();
  expect(first).toBeGreaterThan(200);

  await press(page, "Begin");
  await press(page, "Write");
  await expect.poll(room).toBeLessThan(first);
  expect(Math.round(await topOf(question))).toBe(16);
  await expect(page.getByTestId("where")).toHaveText("at the end");

  await press(page, "Write a lot");
  await expect.poll(room).toBe(0);
  expect(Math.round(await topOf(question))).toBe(16);
  await expect(page.getByTestId("where")).toHaveText("away");
  await press(page, "Finish");

  // The reader goes to the end, and from there on it is followed.
  await page.getByRole("button", { name: "Go to the latest message" }).click();
  await expect.poll(() => left(page)).toBe(0);
  await press(page, "Write");
  await press(page, "Write");
  await expect.poll(() => left(page)).toBe(0);
  await press(page, "Ask");
  const second = page.getByText("New question 22").locator("xpath=ancestor::article");
  await expect.poll(async () => Math.round(await topOf(second))).toBe(16);
});

test("the room below a short answer goes when the reader scrolls up @engines", async ({ page }) => {
  await open(page, "turn");
  await expect.poll(() => left(page)).toBe(0);
  await press(page, "Ask");
  await press(page, "Begin");
  await press(page, "Finish");
  const question = page.getByText("New question 20").locator("xpath=ancestor::article");
  await expect.poll(async () => Math.round(await topOf(question))).toBe(16);
  await log(page).hover();
  await page.mouse.wheel(0, -1000);
  await expect.poll(async () => Math.round(await topOf(question))).toBeGreaterThan(400);
  await page.mouse.wheel(0, 3000);
  await expect.poll(() => left(page)).toBe(0);
  const gap = await log(page).evaluate((el) => {
    const last = [...el.querySelectorAll("article")].at(-1) as HTMLElement;
    return el.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom;
  });
  expect(gap).toBeLessThan(60);
});

test("a long question leaves by the top, so that its answer has room", async ({ page }) => {
  await open(page, "turn");
  await expect.poll(() => left(page)).toBe(0);
  await press(page, "Ask at length");
  const question = page.getByText("A long question.").locator("xpath=ancestor::article");
  const bottom = async () =>
    (await topOf(question)) + ((await question.boundingBox())?.height ?? 0);
  const height = await log(page).evaluate((el) => el.clientHeight);
  await expect.poll(async () => Math.abs((await bottom()) - height * 0.4)).toBeLessThan(1);
});

test("keeps a question at the top when the area changes its height @engines", async ({ page }) => {
  await open(page, "turn");
  await expect.poll(() => left(page)).toBe(0);
  await press(page, "Ask");
  const question = page.getByText("New question 20").locator("xpath=ancestor::article");
  await expect.poll(async () => Math.round(await topOf(question))).toBe(16);
  for (const height of [250, 400]) {
    await press(page, "Shrink");
    await expect.poll(() => log(page).evaluate((el) => el.clientHeight)).toBeLessThan(height);
    await expect.poll(async () => Math.round(await topOf(question))).toBe(16);
  }
});

test("the page of a server stands at the end before its script runs @engines", async ({ page }) => {
  await open(page, "end", true);
  const last = message(page, "m19");
  const bottom = async () => (await topOf(last)) + ((await last.boundingBox())?.height ?? 0);
  const height = await log(page).evaluate((el) => el.clientHeight);
  expect(await bottom()).toBeGreaterThan(height - 60);
  expect(await bottom()).toBeLessThan(height);
});

test("whoever scrolls up before the script runs stays there @engines", async ({ page }) => {
  await open(page, "end", true);
  await log(page).hover();
  await page.mouse.wheel(0, -400);
  await expect.poll(() => log(page).evaluate((el) => el.scrollTop)).toBe(-400);
  const before = await firstSeen(page);
  await page.evaluate(() => window.wake?.());
  await expect.poll(() => left(page)).toBe(400);
  expect((await firstSeen(page)).id).toBe(before.id);
  await expect(page.getByTestId("where")).toHaveText("away");
});

test("goes to a message, and stays there while an answer grows @engines", async ({ page }) => {
  await open(page, "end");
  await expect.poll(() => left(page)).toBe(0);
  await press(page, "Begin");
  await press(page, "To message 4");
  await press(page, "Write a lot");
  await expect(page.getByTestId("arrived")).toHaveText("true");
  expect(Math.round(await topOf(message(page, "m4")))).toBe(16);
  await expect(message(page, "m4")).toBeFocused();
  await press(page, "Write a lot");
  await expect.poll(() => left(page)).toBeGreaterThan(1000);
  expect(Math.round(await topOf(message(page, "m4")))).toBe(16);
  await press(page, "To the end");
  await expect.poll(() => left(page)).toBe(0);
  await press(page, "Write a lot");
  await expect.poll(() => left(page)).toBe(0);
});

test("stops at a message that wasn't drawn before, right above one that was @engines", async ({
  page,
}) => {
  // At once, so that nothing is drawn on the way.
  await page.emulateMedia({ reducedMotion: "reduce" });
  // The last message is so long that the browser leaves the tenth out. The last nineteen are always drawn.
  await open(page, "long end");
  await expect.poll(() => left(page)).toBe(0);
  await press(page, "To message 10");
  await expect(page.getByTestId("arrived")).toHaveText("true");
  // It gets its true height only now, and so do those above it.
  await page.waitForTimeout(300);
  expect(Math.round(await topOf(message(page, "m10")))).toBe(16);
});

test("the way to a message can be left for the end", async ({ page }) => {
  await open(page, "long");
  await expect.poll(() => left(page)).toBe(0);
  await press(page, "To message 4");
  await press(page, "To the end");
  await expect(page.getByTestId("arrived")).toHaveText("false");
  await expect.poll(() => left(page)).toBe(0);
});

test("scrolling up through a long chat doesn't jump @engines", async ({ page }) => {
  await open(page, "long");
  await expect.poll(() => left(page)).toBe(0);
  await log(page).hover();
  for (let step = 0; step < 12; step++) {
    const before = await firstSeen(page);
    await page.mouse.wheel(0, -200);
    // What was first is now 200px further down.
    await expect
      .poll(async () => Math.abs((await topOf(message(page, before.id))) - before.top - 200))
      .toBeLessThan(2);
  }
});

test("the button back is out of reach while the end is in view @engines", async ({ page }) => {
  await open(page, "end");
  await expect.poll(() => left(page)).toBe(0);
  const jump = page.locator("[data-slot=conversation-jump]");
  await expect(jump).toBeHidden();
  await log(page).focus();
  await page.keyboard.press("PageUp");
  await expect(jump).toBeVisible();
  await jump.focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => left(page)).toBe(0);
  await expect(jump).toBeHidden();
  await expect(log(page)).toBeFocused();
});

test("the focus stays in the prompt through a whole answer", async ({ page }) => {
  await open(page, "turn");
  const prompt = page.getByRole("textbox", { name: "Prompt" });
  await prompt.focus();
  for (const name of ["Ask", "Begin", "Write a lot", "Finish"]) await press(page, name);
  await expect(prompt).toBeFocused();
  // Also when the button back is pressed with the mouse.
  await page.getByRole("button", { name: "Go to the latest message" }).click();
  await expect.poll(() => left(page)).toBe(0);
  await expect(prompt).toBeFocused();
});

test("older messages load near the top, once at a time, and keep the place @engines", async ({
  page,
}) => {
  await open(page, "history");
  await expect.poll(() => left(page)).toBe(0);
  await log(page).focus();
  await page.keyboard.press("Home");
  await expect(page.getByTestId("calls")).toHaveText("1");
  await expect(message(page, "m-10")).toBeAttached();
  await expect.poll(async () => (await topOf(message(page, "m0"))) > -20).toBe(true);
  await expect(page.getByTestId("calls")).toHaveText("1");
});

test("another chat opens at its end", async ({ page }) => {
  await open(page, "end");
  await expect.poll(() => left(page)).toBe(0);
  await log(page).hover();
  await page.mouse.wheel(0, -500);
  await expect(page.getByTestId("where")).toHaveText("away");
  await press(page, "Another chat");
  await expect(message(page, "other-m1011")).toBeAttached();
  await expect.poll(() => left(page)).toBe(0);
});

test("a greeting stands in the middle until the first question", async ({ page }) => {
  await open(page, "empty");
  const greeting = page.getByTestId("greeting");
  const middle = async () => {
    const box = await greeting.boundingBox();
    const view = await log(page).boundingBox();
    return (box?.y ?? 0) + (box?.height ?? 0) / 2 - (view?.y ?? 0) - (view?.height ?? 0) / 2;
  };
  expect(Math.abs(await middle())).toBeLessThan(2);
  await press(page, "Ask");
  await expect(greeting).toHaveCount(0);
  await expect.poll(async () => topOf(page.locator("article"))).toBeLessThan(30);
});

test("without following it opens at the start and never moves", async ({ page }) => {
  await open(page, "still");
  const top = () => log(page).evaluate((el) => el.scrollTop);
  expect(await top()).toBe(0);
  await press(page, "Ask");
  await press(page, "Begin");
  await press(page, "Write a lot");
  await expect(page.getByText("Well.")).toBeAttached();
  expect(await top()).toBe(0);
});
