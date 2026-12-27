import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/returns-picker.fixture");

const picture = (name: string) => ({
  name,
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  ),
});

test("sends every picture, also those of an earlier choice, and none that was taken out", async ({
  page,
}) => {
  await openPage(page);
  await page.getByRole("checkbox", { name: /^Stoneware mug/ }).click();
  // Unfolded, or it moves away under the mouse before that is let go, and a list closes again then.
  const panel = page.locator("[data-slot=collapsible-content]");
  await expect(panel).toBeVisible();
  await expect.poll(() => panel.evaluate((el) => el.getAnimations().length)).toBe(0);
  await page.getByRole("combobox").click();
  await page.getByRole("option", { name: "Damaged" }).click();

  const send = page.getByRole("button", { name: "Send" });
  const input = page.getByLabel(/^Pictures/);
  await send.click();
  await expect(input).toBeFocused();
  await expect(page.getByText("Add a picture.")).toBeVisible();

  await input.setInputFiles([picture("one.png"), picture("two.png")]);
  await expect(page.getByText("Add a picture.")).toHaveCount(0);
  await input.setInputFiles([picture("three.png")]);
  await page.getByRole("button", { name: "Remove one.png" }).click();
  await expect(input).toBeFocused();
  await send.click();
  await expect(page.locator("output")).toHaveText(
    "r[0].id=mug r[0].quantity=4 r[0].reason=damaged r[0].photos=two.png r[0].photos=three.png",
  );

  // Folded and opened again, the pictures are still there, for the form too.
  const row = page.getByRole("checkbox", { name: /^Stoneware mug/ });
  await row.click();
  await expect(input).toHaveCount(0);
  await row.click();
  await send.click();
  await expect(page.locator("output")).toContainText("r[0].photos=two.png r[0].photos=three.png");
});

test("what a row asks comes right after it with Tab, and asks for a tick first", async ({
  page,
}) => {
  await openPage(page);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("checkbox", { name: "Return all" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(page.getByRole("checkbox", { name: "Linen shirt" })).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("combobox")).toBeFocused();
});

test("the refund stands beside the list where there is room, and below it on a phone", async ({
  page,
}) => {
  await openPage(page);
  const list = page.getByRole("list");
  const refund = page.getByRole("region", { name: "Your refund" });
  const places = async () => {
    const [a, b] = [await list.boundingBox(), await refund.boundingBox()];
    if (!a || !b) throw new Error("Both are on the page.");
    return { beside: b.x > a.x + a.width, below: b.y > a.y + a.height };
  };
  await page.setViewportSize({ width: 1100, height: 700 });
  expect(await places()).toEqual({ beside: true, below: false });
  await page.setViewportSize({ width: 360, height: 700 });
  expect(await places()).toEqual({ beside: false, below: true });
});

test("words stay whole at 320 px with text of twice the size", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openPage(page);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  // "Stoneware mug" has two words, so two lines are the most that it may take.
  for (const slot of ["name", "all-label"]) {
    const lines = await page
      .locator(`[data-slot=returns-picker-${slot}]`)
      .first()
      .evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size;
      });
    expect(lines, slot).toBeLessThanOrEqual(2);
  }
});
