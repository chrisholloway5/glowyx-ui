import { expect, type Locator, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("item-list");

const rect = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It isn't drawn.");
  return box;
};
const actionsOf = (row: Locator) => row.locator("[data-slot=item-actions]");

test("the whole row is the link, and its actions lie above", async ({ page }) => {
  await open(page, "Page");
  const row = page.getByTestId("first");
  const { x, y, width, height } = await rect(row);
  const slotAt = (left: number, top: number) =>
    page.evaluate(
      ([left, top]) =>
        document
          .elementFromPoint(left as number, top as number)
          ?.closest("a,button,p")
          ?.outerHTML.slice(0, 40),
      [left, top],
    );
  for (const [left, top] of [
    [x + 2, y + 2],
    [x + 30, y + height / 2],
    [x + width / 2, y + height - 2],
  ] as const) {
    expect(await slotAt(left, top)).toContain("<a");
  }
  const button = await rect(row.getByRole("button"));
  expect(await slotAt(button.x + button.width / 2, button.y + button.height / 2)).toContain(
    "<button",
  );
  await page.mouse.click(x + width / 2, y + height - 2);
  await expect(page).toHaveURL(/#first$/);
});

test("text in the description can be selected, and a press on it opens the row", async ({
  page,
}) => {
  await open(page, "Page");
  const text = page.getByTestId("first").getByText("Two pages");
  const { x, y, height } = await rect(text);
  await page.mouse.move(x + 1, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + 60, y + height / 2, { steps: 4 });
  await page.mouse.up();
  expect(await page.evaluate(() => String(getSelection()).length)).toBeGreaterThan(3);
  expect(page.url()).not.toContain("#first");
  await text.click();
  await expect(page).toHaveURL(/#first$/);
});

test("actions that wait for the pointer show with the focus too", async ({ page }) => {
  await open(page, "Page");
  const [first, second] = [page.getByTestId("first"), page.getByTestId("second")];
  await expect(actionsOf(first)).toHaveCSS("opacity", "0");
  await first.hover();
  await expect(actionsOf(first)).toHaveCSS("opacity", "1");
  await expect(actionsOf(second)).toHaveCSS("opacity", "0");
  await second.getByRole("link").focus();
  await expect(actionsOf(second)).toHaveCSS("opacity", "1");
  await page.keyboard.press("Tab");
  await expect(second.getByRole("button")).toBeFocused();
  await expect(actionsOf(second)).toHaveCSS("opacity", "1");
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true });
  test("actions are always there", async ({ page }) => {
    await open(page, "Page");
    await expect(actionsOf(page.getByTestId("first"))).toHaveCSS("opacity", "1");
  });
});

test("a narrow row cuts a long title and puts the time below it", async ({ page }) => {
  await open(page, "Page");
  const row = page.getByTestId("long");
  const title = row.getByRole("link");
  const frame = await rect(page.getByTestId("narrow"));
  const button = await rect(row.getByRole("button"));
  expect(button.x + button.width).toBeLessThanOrEqual(frame.x + frame.width);
  expect(await title.evaluate((title) => title.scrollWidth > title.clientWidth)).toBe(true);
  expect(
    await page.getByTestId("narrow").evaluate((box) => box.scrollWidth <= box.clientWidth),
  ).toBe(true);
  const [meta, words, picture] = [
    await rect(row.getByText("09:40")),
    await rect(title),
    await rect(row.locator("svg")),
  ];
  expect(meta.y).toBeGreaterThan(words.y + words.height);
  expect(meta.x).toBeCloseTo(words.x, 0);
  expect(picture.width).toBe(48);
  // In a wide row it stands beside the title.
  const wide = page.getByTestId("first");
  const [time, name] = [await rect(wide.getByText("09:40")), await rect(wide.getByRole("link"))];
  expect(time.x).toBeGreaterThan(name.x + name.width);
});

test("a title alone in a narrow row stands in the middle of it", async ({ page }) => {
  await open(page, "Page");
  const row = page.getByTestId("alone");
  const [frame, title] = [await rect(row), await rect(row.getByRole("link"))];
  expect(title.y + title.height / 2).toBeCloseTo(frame.y + frame.height / 2, 0);
});

test("only the corners of a card are round, however many columns it has", async ({ page }) => {
  await open(page, "Page");
  const corners = (id: string) =>
    page.getByTestId(id).evaluate((row) => getComputedStyle(row).borderRadius);
  expect(await corners("card-first")).toMatch(/^[1-9][\d.]*px 0px 0px$/);
  expect(await corners("card-last")).toBe("0px");
});

test("rows are as high as they say, and the lines between them start at the text", async ({
  page,
}) => {
  await open(page, "Page");
  const second = page.getByTestId("second");
  expect((await rect(page.getByTestId("first"))).height).toBe(56);
  expect((await rect(page.getByTestId("column-a"))).height).toBe(44);
  const line = await second.evaluate((row) => {
    const { insetInlineStart, width, top } = getComputedStyle(row, "::before");
    return { start: insetInlineStart, width: Number.parseFloat(width), top };
  });
  const [row, title] = [await rect(second), await rect(second.getByRole("link"))];
  expect(line.top).toBe("-1px");
  expect(line.width).toBeCloseTo(row.x + row.width - title.x, 0);
  // Two columns: the second row stands beside the first.
  const [a, b, c] = [
    await rect(page.getByTestId("column-a")),
    await rect(page.getByTestId("column-b")),
    await rect(page.getByTestId("column-c")),
  ];
  expect(b.y).toBe(a.y);
  expect(c.x).toBe(a.x);
  await page.getByTestId("column-b").click();
  await expect(page.getByTestId("pressed")).toHaveText("b");
});

test("a list whose groups are empty draws nothing", async ({ page }) => {
  await open(page, "Page");
  await expect(page.getByTestId("empty")).toBeHidden();
});

test("a sticky heading stays and doesn't cover the row that takes the focus", async ({ page }) => {
  await open(page, "Page");
  const scroller = page.getByTestId("scroller");
  await scroller.evaluate((box) => box.scrollTo(0, 150));
  const top = (await rect(scroller)).y;
  const heading = page.getByRole("heading", { name: "A", exact: true });
  await expect.poll(async () => (await rect(heading)).y).toBeCloseTo(top, 0);
  // Up from a row further down.
  await page.getByTestId("B1").getByRole("link").focus();
  for (let i = 0; i < 8; i++) await page.keyboard.press("Shift+Tab");
  const link = page.getByTestId("A2").getByRole("link");
  await expect(link).toBeFocused();
  const { y, height } = await rect(heading);
  expect((await rect(link)).y).toBeGreaterThanOrEqual(y + height);
});
