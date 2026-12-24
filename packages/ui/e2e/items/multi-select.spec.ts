import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/multi-select.fixture", "body{margin:0}");

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not on the page");
  return { ...box, bottom: box.y + box.height };
}
const shownChips = (scene: Locator) =>
  scene.locator("[data-slot=multi-select-chip]:not([inert])").allTextContents();

test("one row shows as many chips as fit, and measures again when the field grows", async ({
  page,
}) => {
  await openPage(page);
  const scene = page.getByTestId("row");
  const more = scene.locator("[data-slot=multi-select-more]");
  await expect(more).toBeVisible();
  const before = (await shownChips(scene)).length;
  expect(before).toBeGreaterThan(1);
  await expect(more).toHaveText(`+${6 - before}`);
  expect((await boxOf(scene.locator("[data-slot=multi-select-frame]"))).height).toBe(40);
  // Room to type is left.
  expect((await boxOf(scene.getByRole("combobox"))).width).toBeGreaterThanOrEqual(63);

  await scene.evaluate((element) => {
    element.style.width = "700px";
  });
  await expect(more).toHaveCount(0);
  expect(await shownChips(scene)).toHaveLength(6);
  await scene.evaluate((element) => {
    element.style.width = "180px";
  });
  await expect(more).toBeVisible();
  expect((await shownChips(scene)).length).toBeLessThan(before);
  expect((await boxOf(scene.locator("[data-slot=multi-select-frame]"))).height).toBe(40);
});

for (const [id, back] of [
  ["row", "ArrowLeft"],
  ["rtl", "ArrowRight"],
] as const) {
  test(`the arrow keys go past the button for the rest to the chips that show, ${id}`, async ({
    page,
  }) => {
    await openPage(page);
    const scene = page.getByTestId(id);
    await scene.getByRole("combobox").focus();
    await page.keyboard.press(back);
    await expect(scene.locator("[data-slot=multi-select-more]")).toBeFocused();
    await page.keyboard.press(back);
    const shown = await shownChips(scene);
    await expect(scene.getByRole("button", { name: `Remove ${shown.at(-1)}` })).toBeFocused();
    await page.keyboard.press("Delete");
    // The next one has taken its place, if it fits, or its neighbour has the focus.
    await expect(scene.locator("[data-slot=multi-select-row] button:focus")).toHaveCount(1);
  });
}

test("the list moves down as the field grows, and stays open", async ({ page }) => {
  await openPage(page);
  const scene = page.getByTestId("grows");
  const frame = scene.locator("[data-slot=multi-select-frame]");
  await scene.getByRole("combobox").click();
  const list = page.locator("[data-slot=multi-select-content]");
  await expect(list).toBeVisible();
  const before = await boxOf(frame);
  for (const city of ["Madrid", "Lisbon", "Vienna"]) {
    await page.getByRole("option", { name: city }).click();
  }
  await expect(async () => {
    const after = await boxOf(frame);
    expect(after.height).toBeGreaterThan(before.height + 20);
    expect(Math.abs((await boxOf(list)).y - after.bottom - 6)).toBeLessThan(1.5);
  }).toPass();
});

test("the arrow keys reach every one of thousands of options", async ({ page }) => {
  await openPage(page);
  const scene = page.getByTestId("many");
  await scene.getByRole("combobox").click();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option", { name: "Row 1", exact: true })).toHaveAttribute(
    "data-highlighted",
  );
  await page.keyboard.press("ArrowUp");
  const last = page.getByRole("option", { name: "Row 5000", exact: true });
  await expect(last).toHaveAttribute("data-highlighted");
  await expect(last).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(scene.getByRole("button", { name: "Remove Row 5000" })).toBeVisible();
  expect(await page.getByRole("option").count()).toBeLessThan(80);
});

test("every option has a box, and choosing one moves nothing", async ({ page }) => {
  await openPage(page);
  await page.getByTestId("grows").getByRole("combobox").click();
  const option = page.getByRole("option", { name: "Madrid" });
  const label = option.locator("[data-slot=multi-select-item-label]");
  const mark = option.locator("[data-slot=multi-select-mark]");
  await expect(option).toHaveAttribute("aria-selected", "false");
  // The list grows to its size as it opens.
  await expect.poll(async () => (await boxOf(mark)).width).toBe(16);
  expect((await boxOf(mark)).height).toBe(16);
  const before = { row: (await boxOf(option)).height, text: (await boxOf(label)).x };
  await option.click();
  await expect(option).toHaveAttribute("aria-selected", "true");
  expect({ row: (await boxOf(option)).height, text: (await boxOf(label)).x }).toEqual(before);
});

test("the row that chooses all stays in view in a list of thousands, and covers no option", async ({
  page,
}) => {
  await openPage(page);
  await page.getByTestId("all").getByRole("combobox").click();
  const all = page.getByRole("option", { name: "Select all" });
  const list = page.locator("[data-slot=multi-select-list]");
  const marked = page.locator("[data-slot=multi-select-item][data-highlighted]");
  await expect(all).toBeInViewport({ ratio: 1 });
  for (let i = 0; i < 20; i++) await page.keyboard.press("ArrowDown");
  await expect(marked).toHaveText("Row 20");
  await expect(async () => {
    expect((await boxOf(marked)).bottom).toBeLessThanOrEqual((await boxOf(all)).y);
  }).toPass();
  for (const place of [0.5, 1]) {
    await list.evaluate((element, share) => {
      element.scrollTop = element.scrollHeight * share;
    }, place);
    await expect(all).toBeInViewport({ ratio: 1 });
  }
  await expect(page.getByRole("option", { name: "Row 5000", exact: true })).toBeInViewport();
  await all.click();
  await expect(page.getByTestId("all")).toContainText("5000 chosen");
});
