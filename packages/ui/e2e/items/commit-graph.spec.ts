import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/commit-graph.fixture");
const table = (page: Page, name: string) => page.getByRole("table", { name });
const box = (page: Page) => page.getByRole("group", { name: "Long" });

for (const width of [1280, 320]) {
  test(`the lines run on from row to row, also beside a message of several lines, ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    const rows = await table(page, "Short")
      .locator("tbody tr")
      .evaluateAll((rows) =>
        rows.map((row) => {
          const { top, bottom, height } = row.getBoundingClientRect();
          const lines = row.querySelector("[data-slot=commit-graph-lines]") as Element;
          const paths = [...lines.querySelectorAll("path")].map((path) =>
            path.getBoundingClientRect(),
          );
          const box = lines.getBoundingClientRect();
          return {
            height,
            above: Math.abs(box.top - top),
            below: Math.abs(box.bottom - bottom),
            // How far the line that goes furthest falls short of the next row.
            short: bottom - Math.max(...paths.map((path) => path.bottom)),
          };
        }),
      );
    const [merge, picked, first] = rows;
    expect(merge?.height).toBe(32);
    expect(picked?.height).toBeGreaterThan(40);
    expect(first?.height).toBe(32);
    for (const { above, below } of rows) expect(Math.max(above, below)).toBeLessThan(0.1);
    for (const row of [merge, picked]) expect(row?.short).toBeLessThanOrEqual(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test("the first line of a picked message stands beside its dot", async ({ page }) => {
  await open(page);
  const away = await table(page, "Short")
    .locator("tbody tr")
    .nth(1)
    .evaluate((row) => {
      const middle = ({ top, height }: DOMRect) => top + height / 2;
      const text = document.createRange();
      text.selectNodeContents(row.querySelector("[data-slot=commit-graph-text]") as Element);
      const dot = row.querySelector("[data-slot=commit-graph-dot]") as Element;
      return Math.abs(
        middle(text.getClientRects()[0] as DOMRect) - middle(dot.getBoundingClientRect()),
      );
    });
  expect(away).toBeLessThan(1);
});

test("a short name of a branch is whole beside a long one", async ({ page }) => {
  await page.setViewportSize({ width: 500, height: 900 });
  await open(page);
  const cut = await table(page, "Growing")
    .locator("[data-slot=commit-graph-ref-name]")
    .evaluateAll((names) => names.map((name) => name.scrollWidth - name.clientWidth));
  expect(cut).toHaveLength(2);
  expect(cut[0]).toBeGreaterThan(20);
  expect(cut[1]).toBeLessThanOrEqual(1);
});

test("a narrow graph keeps the message and leaves out what stands beside it", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page);
  await expect(table(page, "Long").getByRole("columnheader")).toHaveText(["Message"]);
  const message = page.getByRole("button", { name: "Change 0", exact: true });
  expect((await message.boundingBox())?.width).toBeGreaterThan(200);
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(table(page, "Long").getByRole("columnheader")).toHaveText([
    "Message",
    "Author",
    "Date",
    "ID",
  ]);
});

test("a long list draws what one scrolls to, with its columns still and its header in sight", async ({
  page,
}) => {
  await open(page);
  const left = () =>
    table(page, "Long")
      .getByRole("columnheader", { name: "Author" })
      .evaluate((head) => head.getBoundingClientRect().left);
  const before = await left();
  await box(page).evaluate((element) => element.scrollTo(0, 200 * 32));
  await expect(page.getByRole("button", { name: "Change 201", exact: true })).toBeInViewport();
  expect(await table(page, "Long").locator("tr").count()).toBeLessThan(60);
  await expect(table(page, "Long").getByRole("columnheader", { name: "Author" })).toBeInViewport();
  expect(await left()).toBe(before);
});

test("Tab goes on through the rows that weren't drawn", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Change 0", exact: true }).focus();
  for (let i = 0; i < 25; i++) await page.keyboard.press("Tab");
  const last = page.getByRole("button", { name: "Change 25", exact: true });
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport({ ratio: 1 });
});

test("older ones come below, and nothing that one reads moves", async ({ page }) => {
  await open(page);
  await box(page).evaluate((element) => element.scrollTo(0, 100_000));
  const last = page.getByRole("button", { name: "Change 399", exact: true });
  await expect(last).toBeInViewport();
  const top = () => last.evaluate((button) => button.getBoundingClientRect().top);
  const before = await top();
  await page.getByRole("button", { name: "Show older" }).click();
  await expect(table(page, "Long")).toHaveAttribute("aria-rowcount", "801");
  expect(Math.abs((await top()) - before)).toBeLessThan(1);
  await expect(page.getByRole("button", { name: "Show older" })).toHaveCount(0);
});

for (const text of [100, 200]) {
  test(`a list that becomes long stays where one reads, with text of ${text}%`, async ({
    page,
  }) => {
    await open(page, { host: `html{font-size:${text}%}` });
    await page
      .getByRole("group", { name: "Growing" })
      .evaluate((element) => element.scrollTo(0, 100_000));
    const step = page.getByText("Step 148", { exact: true });
    const top = () => step.evaluate((message) => message.getBoundingClientRect().top);
    // Now, and not by the click, which would move the page after `before` was read.
    await page.getByRole("button", { name: "Earlier steps" }).scrollIntoViewIfNeeded();
    const before = await top();
    await page.getByRole("button", { name: "Earlier steps" }).click();
    await expect(table(page, "Growing")).toHaveAttribute("aria-rowcount", "301");
    await expect(step).toBeInViewport();
    expect(Math.abs((await top()) - before)).toBeLessThan(1);
  });
}
