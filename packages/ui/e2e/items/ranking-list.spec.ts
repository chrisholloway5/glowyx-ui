import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/ranking-list.fixture");
const everywhere = { tag: "@engines" };

const group = (page: Page, name: string) => page.getByRole("group", { name });
const list = (page: Page, name: string, at = 0) => group(page, name).getByRole("list").nth(at);
const labels = (list: Locator) => list.locator("[data-slot=ranking-list-label]");
const row = (within: Locator, label: string) =>
  within.locator("[data-slot=ranking-list-item]").filter({ hasText: label });
const middle = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not drawn");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test("a dragged item shows where it will land, and lands there", everywhere, async ({ page }) => {
  await open(page);
  const all = list(page, "All");
  const target = await row(all, "Space").boundingBox();
  const { x, y } = await middle(page.getByRole("button", { name: "Move Price, place 1 of 5" }));
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 130, { steps: 5 });
  // The rows count up again at once.
  await expect(all.getByRole("textbox", { name: "Place of Price" })).toHaveValue("3");
  await expect(all.getByRole("textbox", { name: "Place of Range" })).toHaveValue("1");
  // Its height is Price's, and it ends where the third row ended.
  const frame = await all.locator("[data-slot=ranking-list-frame]").boundingBox();
  expect((frame?.y ?? 0) + (frame?.height ?? 0)).toBeCloseTo(
    (target?.y ?? 0) + (target?.height ?? 0),
    0,
  );
  await page.mouse.up();
  await expect(labels(all)).toHaveText(["Range", "Space", "Price", "Looks", "Sound"]);
  await expect(all.locator("[data-slot=ranking-list-frame]")).toHaveCount(0);
  await expect
    .poll(async () => (await row(all, "Price").boundingBox())?.y)
    .toBeCloseTo(frame?.y ?? 0, 0);
  // No menu after a drag, and no question left.
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(page.getByText("This is your order")).toBeVisible();
});

test("Escape puts it back, and that is no answer", async ({ page }) => {
  await open(page);
  const { x, y } = await middle(page.getByRole("button", { name: "Move Price, place 1 of 5" }));
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 130, { steps: 4 });
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(labels(list(page, "All"))).toHaveText(["Price", "Range", "Space", "Looks", "Sound"]);
  await expect(page.getByRole("button", { name: "Keep this order" })).toBeVisible();
});

test("a press on another row counts when a number was typed", everywhere, async ({ page }) => {
  await open(page);
  const all = list(page, "All");
  await all.getByRole("textbox", { name: "Place of Sound" }).click();
  await page.waitForTimeout(100);
  await page.keyboard.press("1");
  // The rows would have changed places under the mouse.
  await all.getByRole("button", { name: "Move Looks up" }).click();
  await expect(labels(all)).toHaveText(["Sound", "Price", "Range", "Looks", "Space"]);
  await expect(all.getByRole("button", { name: "Move Looks up" })).toBeFocused();
});

test("chooses from the other list with a press and with a drag", everywhere, async ({ page }) => {
  await open(page);
  const [few, rest] = [list(page, "Few"), list(page, "Few", 1)];
  await row(rest, "Space").getByRole("button").click();
  await expect(labels(few)).toHaveText(["Space"]);
  // It glides there first.
  await page.waitForTimeout(250);
  const target = await middle(row(few, "Space"));
  const { x, y } = await middle(row(rest, "Looks").getByRole("button"));
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(target.x, target.y - 10, { steps: 6 });
  await page.mouse.up();
  await expect(labels(few)).toHaveText(["Looks", "Space"]);
  await expect(labels(rest)).toHaveText(["Price", "Range", "Sound"]);
  await expect(group(page, "Few")).toContainText("2 of 2");
  // Back again. The place where it is let go is kept.
  await page.waitForTimeout(250);
  const back = await middle(row(rest, "Sound"));
  const handle = await middle(few.getByRole("button", { name: "Move Looks, place 1 of 2" }));
  await page.mouse.move(handle.x, handle.y);
  await page.mouse.down();
  await page.mouse.move(handle.x, back.y + 30, { steps: 6 });
  await page.mouse.up();
  await expect(labels(rest)).toHaveText(["Price", "Range", "Sound", "Looks"]);
  await expect(labels(few)).toHaveText(["Space"]);
  // A reset forgets that place too.
  await page.getByRole("button", { name: "Start again" }).click();
  await expect(labels(few)).toHaveCount(0);
  await expect(labels(rest)).toHaveText(["Price", "Range", "Space", "Looks", "Sound"]);
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("the page scrolls beside the handle, and the handle drags", async ({ page }) => {
    await open(page);
    const client = await page.context().newCDPSession(page);
    const slide = async (x: number, y: number, by: number) => {
      const touch = (type: "touchStart" | "touchMove" | "touchEnd", at?: number) =>
        client.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: at === undefined ? [] : [{ x, y: at }],
        });
      await touch("touchStart", y);
      for (let step = 1; step <= 8; step += 1) await touch("touchMove", y + (by * step) / 8);
      await touch("touchEnd");
    };
    const all = list(page, "All");
    const handle = await middle(page.getByRole("button", { name: "Move Price, place 1 of 5" }));
    await slide(handle.x, handle.y, 80);
    await expect(labels(all)).toHaveText(["Range", "Price", "Space", "Looks", "Sound"]);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    for (const label of [labels(all).last(), row(list(page, "Few", 1), "Range")]) {
      const before = await page.evaluate(() => window.scrollY);
      const { x, y } = await middle(label);
      await slide(x, y, -100);
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before + 40);
    }
    await expect(labels(list(page, "Few"))).toHaveCount(0);
  });
});
