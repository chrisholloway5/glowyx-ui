import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage, picture } from "./page.js";

const { open } = itemPage("vote");

const votes = (page: Page) => page.locator("[data-slot=vote]");
const vote = (page: Page, label: string) => page.getByRole("group", { name: label, exact: true });
const count = (vote: Locator) => vote.locator("[data-slot=vote-count]");
const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("it isn't drawn");
  return box;
};
const boxes = (parts: Locator) =>
  parts.evaluateAll((all) =>
    all.map((part) => {
      const { x, y, width, height } = part.getBoundingClientRect();
      return { x, y, width, height };
    }),
  );

test("nothing moves by a vote: from 9 to 10, from 999 to 1K, from up to down", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Sums");
  const all = page.locator("main button");
  const before = await boxes(all);
  expect(before).toHaveLength(22);
  const texts = () => page.locator("[data-slot=vote-count]").allTextContents();
  for (const up of await page.getByRole("button", { name: "Vote up" }).all()) await up.click();
  await page.getByRole("button", { name: /^Only up/ }).click();
  await page.getByRole("button", { name: /^Hidden/ }).click();
  expect(await texts()).toEqual([
    "10",
    "10",
    "100",
    "100",
    "1K",
    "1K",
    "1",
    "1",
    "−8",
    "−8",
    "100",
    "129",
  ]);
  expect(await boxes(all)).toEqual(before);
  for (const down of await page.getByRole("button", { name: "Vote down" }).all()) {
    await down.click();
  }
  expect(await texts()).toEqual([
    "8",
    "8",
    "98",
    "98",
    "998",
    "998",
    "−1",
    "−1",
    "−10",
    "−10",
    "100",
    "129",
  ]);
  expect(await boxes(all)).toEqual(before);
});

test("every button is 24px or more, and inside its frame", async ({ page }) => {
  await open(page, "Sizes");
  const all = await votes(page).all();
  expect(all).toHaveLength(24);
  for (const each of all) {
    const frame = await boxOf(each);
    for (const button of await each.getByRole("button").all()) {
      const box = await boxOf(button);
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
      expect(box.x).toBeGreaterThanOrEqual(frame.x);
      expect(box.x + box.width).toBeLessThanOrEqual(frame.x + frame.width);
      expect(box.y).toBeGreaterThanOrEqual(frame.y);
      expect(box.y + box.height).toBeLessThanOrEqual(frame.y + frame.height);
    }
  }
});

test("keeps its own size beside more than it", async ({ page }) => {
  await open(page, "Stretched");
  const row = await boxOf(page.getByTestId("row"));
  const [stacked, pair, seen] = await boxes(votes(page));
  expect(row.height).toBe(120);
  expect(stacked?.height).toBeLessThan(70);
  expect(pair?.width).toBeLessThan(140);
  expect(seen?.width).toBeLessThan(90);
  // With a button or without, a row is as high.
  expect(seen?.height).toBe(pair?.height);
});

test("a reason opens with the keyboard, its link is reached, and the focus comes back", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Reason");
  const button = page.getByRole("button", { name: "Vote for: shared calendar, 7 votes" });
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  await page.keyboard.press("Enter");
  const popover = page.getByRole("dialog", { name: "To vote, sign in." });
  await expect(popover).toBeVisible();
  await expect(popover.getByRole("link", { name: "sign in" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(popover).toBeHidden();
  await expect(button).toBeFocused();
  await expect(count(votes(page))).toHaveText("7");
});

test("a refused vote goes back and says so, and the focus stays", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Refused");
  const button = page.getByRole("button", { name: /^Vote for/ });
  await button.focus();
  await page.keyboard.press("Space");
  const note = page.getByRole("dialog", { name: "Your vote was not saved. Try again." });
  await expect(note).toBeInViewport({ ratio: 1 });
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await expect(count(votes(page))).toHaveText("7");
  await expect(page.locator("[data-slot=announcer]")).toHaveText(
    "Your vote was not saved. Try again.",
  );
});

test.describe("in a German browser", () => {
  test.use({ locale: "de-DE" });
  test("the server's number is taken over without a fault, and then written in German", {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, "Language", { hydrate: "never" });
    await expect(count(votes(page))).toHaveText("−1.2K");
    await expect(votes(page)).toContainText("−1,234 votes");
    await open(page, "Language");
    await expect(count(votes(page))).toHaveText("−1234");
    await expect(votes(page)).toContainText("−1.234 votes");
  });
});

test.describe("in forced colours", () => {
  test.use({ contextOptions: { forcedColors: "active" } });
  test("the chosen side is filled and the other isn't", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "WebKit has no forced colours");
    await open(page, "Sums");
    const first = vote(page, "9 row");
    const middle = async (name: string) => {
      const box = await boxOf(first.getByRole("button", { name }).locator("svg"));
      const pixels = await picture(page, box);
      // The middle of the arrow, a little above or below it, where no line of its outline is.
      return pixels.at(Math.round(box.width / 2), Math.round(box.height / 2)).join();
    };
    const empty = await middle("Vote up");
    expect(await middle("Vote down")).toBe(empty);
    await first.getByRole("button", { name: "Vote up" }).click();
    await page.mouse.move(0, 0);
    await expect.poll(() => middle("Vote up")).not.toBe(empty);
    expect(await middle("Vote down")).toBe(empty);
  });
});
