import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("chat-notice");

const notice = (scope: Page | Locator) => scope.locator("[data-slot=chat-notice]");
async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It isn't drawn.");
  return { ...box, bottom: box.y + box.height, right: box.x + box.width };
}
/** Where the words in an element begin, whatever room is around them. */
const startOfText = (locator: Locator) =>
  locator.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return range.getBoundingClientRect().left;
  });

test("the focus goes on to the prompt when the notice goes with it @engines", async ({ page }) => {
  await open(page, "Retry");
  await page.getByRole("button", { name: "Before" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Try again" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(notice(page)).toHaveCount(0);
  await expect(page.getByPlaceholder("Ask anything")).toBeFocused();
});

test("a press with the pointer leaves the prompt alone", async ({ page }) => {
  await open(page, "Retry");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(notice(page)).toHaveCount(0);
  await expect(page.getByPlaceholder("Ask anything")).not.toBeFocused();
});

test("a line is as high with buttons as without them", async ({ page }) => {
  await open(page, "Lines");
  const bare = await boxOf(notice(page.getByTestId("bare")));
  const buttons = await boxOf(notice(page.getByTestId("buttons")));
  expect(bare.height).toBe(32);
  expect(buttons.height).toBe(32);
  const button = await boxOf(
    page.getByTestId("buttons").getByRole("button", { name: "See plans" }),
  );
  expect(button.y).toBeGreaterThanOrEqual(buttons.y);
  expect(button.bottom).toBeLessThanOrEqual(buttons.bottom);
});

test("where there is no room the button's word begins below the title's", async ({ page }) => {
  await open(page, "Lines");
  for (const name of ["narrow", "narrow-card"]) {
    const row = page.getByTestId(name);
    const title = row.locator("[data-slot=chat-notice-title]");
    const button = row.getByRole("button", { name: "See plans" });
    expect((await boxOf(button)).y).toBeGreaterThan((await boxOf(title)).y + 20);
    expect(await startOfText(button)).toBeCloseTo(await startOfText(title), 0);
  }
});

test("the prompt covers the end of the bar, and nothing that is in it @engines", async ({
  page,
}) => {
  await open(page, "Bar");
  const details = page.getByRole("button", { name: "Details" });
  await expect(notice(page)).toContainText("Try again in");
  /** All in one moment, since the box unfolds. */
  const look = () =>
    page.evaluate(() => {
      const at = (selector: string) =>
        [...document.querySelectorAll(selector)].at(-1)?.getBoundingClientRect() ?? new DOMRect();
      const bar = at("[data-slot=chat-notice]");
      const prompt = at("[data-slot=prompt-input]");
      const top = document.elementFromPoint(prompt.x + prompt.width / 2, bar.bottom - 2);
      return {
        overlaps: Math.round(bar.bottom - prompt.y),
        inset: [Math.round(bar.x - prompt.x), Math.round(prompt.right - bar.right)],
        isUnderneath: top?.closest("[data-slot=prompt-input]") !== null,
        room: Math.round(
          prompt.y - at("[data-slot=chat-notice-details],[data-slot=collapsible-trigger]").bottom,
        ),
      };
    });
  const joined = { overlaps: 12, inset: [8, 8], isUnderneath: true };
  expect(await look()).toEqual({ ...joined, room: 4 });
  await details.click();
  const box = page.locator("[data-slot=chat-notice-details]");
  await expect.poll(async () => (await boxOf(box)).height).toBeGreaterThan(150);
  await expect.poll(look).toEqual({ ...joined, room: 8 });
});

test("the technical text can be copied and scrolled, and is only text @engines", async ({
  page,
}) => {
  await open(page, "Lines");
  await page.evaluate(() => {
    const clipboard = {
      writeText: async (text: string) => {
        document.documentElement.dataset.copied = text;
      },
    };
    Object.defineProperty(navigator, "clipboard", { value: clipboard, configurable: true });
  });
  const row = page.getByTestId("buttons");
  await row.getByRole("button", { name: "Details" }).click();
  await expect(row).toContainText("<b>retry-after: 12</b>");
  await expect(row.locator("b")).toHaveCount(0);
  const box = row.getByRole("group", { name: "Details" });
  await expect(box).toHaveAttribute("tabindex", "0");
  await row.getByRole("button", { name: "Copy the details" }).click();
  await expect(row.locator("[data-copied]")).toHaveCount(1);
  const copied = await page.evaluate(() => document.documentElement.dataset.copied);
  expect(copied?.split("\n").slice(0, 2)).toEqual([
    "503 Service Unavailable",
    "<b>retry-after: 12</b>",
  ]);
});

test("comes and goes with the browser's connection @engines", async ({ page, context }) => {
  await open(page, "Connection");
  await expect(notice(page)).toHaveCount(0);
  await context.setOffline(true);
  await expect(notice(page)).toHaveText("You are offline");
  await expect(page.getByRole("alert")).toHaveText("You are offline.");
  await context.setOffline(false);
  await expect(notice(page)).toHaveText("Back online");
  await expect(notice(page)).toHaveCount(0);
});
