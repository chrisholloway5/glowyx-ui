import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("confirm-popover");

const trigger = (page: Page, name: string) =>
  page.locator("[data-slot=confirm-popover-trigger]", { hasText: new RegExp(`${name}$`) });
const question = (page: Page, name: string) =>
  page.getByRole("dialog", { name: `Remove ${name}?` });

test("the focus goes on to the next row, by keyboard alone", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Members");
  await trigger(page, "Person 2").focus();
  for (const name of ["Person 2", "Person 3"]) {
    await page.keyboard.press("Enter");
    const yes = question(page, name).getByRole("button", { name: "Yes" });
    await expect(yes).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(yes).toHaveAttribute("aria-busy", "true");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  await expect(trigger(page, "Person 4")).toBeFocused();
  await expect(page.locator("output")).toHaveText("2");
});

test("Enter held down asks and doesn't answer", async ({ page }) => {
  await open(page, "Members");
  await trigger(page, "Person 2").focus();
  await page.keyboard.down("Enter");
  await expect(question(page, "Person 2").getByRole("button", { name: "Yes" })).toBeFocused();
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(question(page, "Person 2")).toBeVisible();
  await expect(page.locator("output")).toHaveText("0");
});

test("Tab stays inside, and a press on another trigger moves the question", async ({ page }) => {
  await open(page, "Members");
  await trigger(page, "Person 1").click();
  const cancel = question(page, "Person 1").getByRole("button", { name: "Cancel" });
  await page.keyboard.press("Tab");
  await expect(cancel).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(question(page, "Person 1").getByRole("button", { name: "Yes" })).toBeFocused();
  await trigger(page, "Person 5").click();
  await expect(question(page, "Person 5")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(1);
});

test("a press outside closes it, but not while it works, and leaves the focus there", async ({
  page,
}) => {
  await open(page, "Members");
  // By its text: the page around an open question is hidden from a screen reader.
  const elsewhere = page.getByText("Elsewhere", { exact: true });
  await trigger(page, "Person 4").click();
  await elsewhere.click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(elsewhere).toBeFocused();
  await trigger(page, "Person 4").click();
  await question(page, "Person 4").getByRole("button", { name: "Yes" }).click();
  await page.mouse.click(700, 20);
  await expect(question(page, "Person 4")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("it goes out of sight with its trigger", async ({ page }) => {
  await open(page, "Members");
  await trigger(page, "Person 3").click();
  const popup = question(page, "Person 3");
  await expect(popup).toHaveCSS("opacity", "1");
  await page.getByTestId("box").evaluate((box) => box.scrollTo(0, 400));
  await expect(popup).toHaveCSS("opacity", "0");
  await page.getByTestId("box").evaluate((box) => box.scrollTo(0, 0));
  await expect(popup).toHaveCSS("opacity", "1");
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 640 } });

  test("it fits, with buttons for a finger", async ({ page }) => {
    await open(page, "Members");
    await trigger(page, "Person 3").tap();
    const popup = question(page, "Person 3");
    await expect(popup).toHaveCSS("opacity", "1");
    const at = await popup.boundingBox();
    expect(at?.x).toBeGreaterThanOrEqual(0);
    expect((at?.x ?? 0) + (at?.width ?? 0)).toBeLessThanOrEqual(320);
    for (const name of ["Cancel", "Yes"]) {
      const button = await popup.getByRole("button", { name }).boundingBox();
      expect(button?.height).toBeGreaterThanOrEqual(44);
    }
  });
});
