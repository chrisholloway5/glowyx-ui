import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./virtual-list.fixture.js";

const open = fixture("../items/virtual-list.fixture");
const everywhere = { tag: "@engines" };

const settled = (page: Page) =>
  page.evaluate(async () => {
    for (let frame = 0; frame < 4; frame += 1) {
      await new Promise((done) => requestAnimationFrame(done));
      await new Promise((done) => setTimeout(done));
    }
  });
const boxOf = (list: Locator) => list.locator("[data-slot=virtual-list-box]");
const scrollTo = async (page: Page, list: Locator, top: number) => {
  await boxOf(list).evaluate((box, top) => box.scrollTo({ top }), top);
  await settled(page);
};
/** The first item in view: its place among all, and how far its top is from the box's. */
const top = (list: Locator) =>
  boxOf(list).evaluate((box) => {
    const from = box.getBoundingClientRect().top;
    const item = [...box.querySelectorAll<HTMLElement>("li")].find(
      (li) => li.getBoundingClientRect().bottom > from + 1,
    );
    return {
      text: item?.textContent,
      at: Math.round((item?.getBoundingClientRect().top ?? 0) - from),
    };
  });

test(
  "draws few of many wherever it is, and says which are in view",
  everywhere,
  async ({ page }) => {
    await open(page);
    const list = page.getByTestId("any-height");
    for (const place of [0, 90_000, 400_000]) {
      await scrollTo(page, list, place);
      expect(await list.locator("li").count()).toBeLessThan(60);
      const first = await top(list);
      const range = await page.evaluate(() => window.range);
      expect(first.text).toBe(`Row ${range?.first}`);
      expect(range?.last).toBeGreaterThan(range?.first ?? 0);
    }
    const item = list.locator("li").first();
    expect(await item.getAttribute("aria-setsize")).toBe("10000");
    expect(await item.textContent()).toBe(
      `Row ${Number(await item.getAttribute("aria-posinset")) - 1}`,
    );
  },
);

test("moves nothing on screen when others come in front", everywhere, async ({ page }) => {
  await open(page);
  const list = page.getByTestId("any-height");
  await scrollTo(page, list, 30_000);
  const before = await top(list);
  await page.getByRole("button", { name: "Add in front" }).click();
  await settled(page);
  expect(await top(list)).toEqual(before);
});

test("keeps the item with the focus, and Tab goes on from it", everywhere, async ({ page }) => {
  await open(page);
  const list = page.getByTestId("any-height");
  await list.getByRole("button", { name: "Row 3", exact: true }).focus();
  await scrollTo(page, list, 200_000);
  await expect(list.getByRole("button", { name: "Row 3", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await settled(page);
  await expect(list.getByRole("button", { name: "Row 4", exact: true })).toBeFocused();
  await expect(list.getByRole("button", { name: "Row 4", exact: true })).toBeInViewport();
});

test("goes to an item that was never drawn", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Go to 7000" }).click();
  await settled(page);
  expect(await top(page.getByTestId("any-height"))).toEqual({ text: "Row 7000", at: 0 });
});

test(
  "holds a group's heading at the top until the next one pushes it out",
  everywhere,
  async ({ page }) => {
    await open(page);
    const list = page.getByTestId("groups");
    const headings = () =>
      boxOf(list).evaluate((box) => {
        const from = box.getBoundingClientRect().top;
        return Object.fromEntries(
          [...box.querySelectorAll("[data-slot=virtual-list-group-label]")].map((label) => [
            label.textContent,
            Math.round(label.getBoundingClientRect().top - from),
          ]),
        );
      });
    // A group is 32px of heading and 40 items of 30px.
    const group = 32 + 40 * 30;
    await scrollTo(page, list, group * 3 + 600);
    expect(await headings()).toMatchObject({ "Group 3": 0 });
    await scrollTo(page, list, group * 4 - 12);
    expect(await headings()).toMatchObject({ "Group 3": -20, "Group 4": 12 });
    const item = list.locator("li").last();
    expect(await item.getAttribute("aria-setsize")).toBe("40");
  },
);

test("keeps its place when another number of columns fits", async ({ page }) => {
  await open(page);
  const list = page.getByTestId("grid");
  await scrollTo(page, list, 6000);
  expect((await top(list)).text).toBe("Card 400");
  await page.getByTestId("frame").evaluate((frame) => {
    frame.style.width = "430px";
  });
  await settled(page);
  expect((await top(list)).text).toBe("Card 400");
  expect(
    await list.locator("ul").evaluate((ul) => getComputedStyle(ul).gridTemplateColumns),
  ).toMatch(/^\S+ \S+$/);
});

test("lets the browser's search find an item far below with css", async ({ page }) => {
  await open(page);
  const list = page.getByTestId("css");
  await expect(list.locator("li")).toHaveCount(1500);
  const found = await page.evaluate(() =>
    (window as unknown as { find: (text: string) => boolean }).find("no. 10234."),
  );
  expect(found).toBe(true);
  // This one only selects what it found. The browser's own search goes there, too.
  await page.evaluate(() => getSelection()?.focusNode?.parentElement?.scrollIntoView());
  await settled(page);
  await expect(list.getByText("Receipt no. 10234.")).toBeInViewport();
});

test("is a stop for Tab only when nothing in it is", async ({ page }) => {
  await open(page);
  await expect(boxOf(page.getByTestId("groups"))).toHaveAttribute("tabindex", "0");
  await expect(boxOf(page.getByTestId("any-height"))).not.toHaveAttribute("tabindex", /./);
});
