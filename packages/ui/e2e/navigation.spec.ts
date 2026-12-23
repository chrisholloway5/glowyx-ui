import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "./support.js";

const open = fixture("navigation");

test("a disabled Previous rendered as a link goes nowhere, by mouse or by keyboard", async ({
  page,
}) => {
  await open(page);
  const pages = page.getByRole("navigation", { name: "Pagination" });
  const before = page.url();
  const previous = pages.getByRole("link", { name: "Previous" });
  await previous.click({ force: true });
  await previous.focus();
  await expect(previous).toBeFocused();
  await page.keyboard.press("Enter");
  expect(page.url()).toBe(before);
  // The same presses do move along a link that is in use.
  await pages.getByRole("link", { name: "Next" }).click();
  await expect(page).toHaveURL(/#2$/);
});

const heightOf = async (locator: Locator) => (await locator.boundingBox())?.height ?? 0;

test("a vertical tab list ends with its last tab, unless it is told to stretch", async ({
  page,
}) => {
  await open(page);
  const list = page.getByTestId("vertical");
  const box = await list.boundingBox();
  const last = await list.getByRole("tab", { name: "Privacy" }).boundingBox();
  if (!box || !last) throw new Error("the list is not on the page");
  // 4px is the list's own padding.
  expect(box.y + box.height).toBeCloseTo(last.y + last.height + 4, 0);
  expect(await heightOf(page.getByTestId("stretched"))).toBeGreaterThanOrEqual(320);
});

test("the arrow keys follow the page's direction inside DirectionProvider", async ({ page }) => {
  await open(page, { dir: "rtl" });
  const list = page.getByTestId("provider");
  const first = list.getByRole("tab", { name: "First" });
  const second = list.getByRole("tab", { name: "Second" });
  await first.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(second).toBeFocused();
  await expect(second).toHaveAttribute("aria-selected", "true");
  const [a, b] = [await first.boundingBox(), await second.boundingBox()];
  expect(b?.x ?? 0).toBeLessThan(a?.x ?? 0);
  await page.keyboard.press("ArrowRight");
  await expect(first).toBeFocused();
  // dir alone turns the picture round but not the keys, which is why the docs name the provider.
  const alone = page.getByTestId("page-direction");
  await alone.getByRole("tab", { name: "First" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(alone.getByRole("tab", { name: "Third" })).toBeFocused();
});
