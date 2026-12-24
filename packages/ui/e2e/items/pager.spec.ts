import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/pager.fixture");
test.use({ viewport: { width: 1000, height: 600 } });

const narrow = (page: Page, width: number) =>
  page.locator("#box").evaluate((el, width) => {
    (el as HTMLElement).style.width = `${width}px`;
  }, width);
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test("the arrows stay where they are from the first page to the last", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const places = async () => [
    await button(page, "Previous").boundingBox(),
    await button(page, "Next").boundingBox(),
  ];
  const first = await places();
  for (const at of [2, 3, 4, 5, 6]) {
    await button(page, "Next").click();
    await expect(page.locator('[aria-current="page"]')).toHaveText(String(at));
    expect(await places()).toEqual(first);
  }
  await button(page, "Page 118").click();
  await expect(page.locator('[aria-current="page"]')).toHaveText("118");
  expect(await places()).toEqual(first);
});

test("says the page between two arrows where it is narrow", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await expect(page.getByText("1 of 118", { exact: true })).toBeHidden();
  await narrow(page, 360);
  await expect(page.getByText("1 of 118", { exact: true })).toBeVisible();
  await expect(button(page, "Page 2")).toBeHidden();
  const [range, next] = [page.getByText("1 to 20 of 2,360"), button(page, "Next")];
  const above = await range.boundingBox();
  expect((above?.y ?? 0) + (above?.height ?? 0)).toBeLessThan((await next.boundingBox())?.y ?? 0);
  const before = await next.boundingBox();
  await next.click();
  await expect(page.getByText("2 of 118", { exact: true })).toBeVisible();
  expect(await next.boundingBox()).toEqual(before);
  expect(await page.locator("#box").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test("the focus stays on what was pressed", async ({ page }) => {
  await open(page);
  await button(page, "Page 118").focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Page 118")).toBeFocused();
  await button(page, "Page 117").focus();
  await page.keyboard.press("Space");
  await expect(button(page, "Page 117")).toBeFocused();
  await button(page, "Next").focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Next")).toHaveAttribute("aria-disabled", "true");
  await expect(button(page, "Next")).toBeFocused();
});
