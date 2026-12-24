import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/resizable-panels.fixture");

const files = (page: Page) => page.getByRole("separator", { name: "Resize the files" });
const widths = (page: Page) =>
  page
    .getByTestId("panes")
    .locator("[data-slot=resizable-panel]")
    .evaluateAll((panels) =>
      panels.map((panel) => Math.round(panel.getBoundingClientRect().width)),
    );

/** Presses the middle of the first line, moves by so many px and lets go. */
async function drag(page: Page, by: number) {
  const box = await files(page).boundingBox();
  if (!box) throw new Error("The line has no box");
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + by, y, { steps: 6 });
  await expect(files(page)).toHaveAttribute("data-dragging", "");
  await page.mouse.up();
}

test("the line stays under the pointer, and pushes the next one on", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  expect(await widths(page)).toEqual([200, 300, 300]);
  await drag(page, 100);
  await expect.poll(() => widths(page)).toEqual([300, 200, 300]);
  await expect(files(page)).toHaveAttribute("aria-valuenow", "300");
  // What the line hears, for when it stays behind.
  await page.evaluate(() => {
    const heard: string[] = [];
    Object.assign(window, { heard });
    for (const type of [
      "pointerdown",
      "pointermove",
      "pointerup",
      "pointercancel",
      "gotpointercapture",
      "lostpointercapture",
      "dragstart",
      "selectstart",
    ]) {
      window.addEventListener(
        type,
        (event) => {
          const { clientX, target } = event as PointerEvent;
          heard.push(
            `${type} ${Math.round(clientX)} ${(target as Element).getAttribute("data-slot")}`,
          );
        },
        true,
      );
    }
  });
  await drag(page, 150);
  await expect
    .poll(async () => {
      const now = await widths(page);
      if (now[0] === 450) return now;
      return [...now, await page.evaluate(() => (window as unknown as { heard: string[] }).heard)];
    })
    .toEqual([450, 150, 200]);
});

test("keeps a width in px while the group grows", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await drag(page, 40);
  await expect.poll(() => widths(page)).toEqual([240, 260, 300]);
  await page.getByRole("button", { name: "Widen" }).click();
  await expect.poll(async () => (await widths(page))[0]).toBe(240);
  const [, code = 0, side = 0] = await widths(page);
  expect(code + side).toBe(760);
  expect(code / side).toBeCloseTo(260 / 300, 1);
});

test("closes when it is dragged to the edge, and opens with Enter", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await drag(page, -170);
  await expect.poll(() => widths(page)).toEqual([0, 500, 300]);
  await expect(page.getByRole("link", { name: "A file" })).toBeHidden();
  await files(page).press("Enter");
  await expect.poll(async () => (await widths(page))[0]).toBe(200);
  await expect(page.getByRole("link", { name: "A file" })).toBeVisible();
});

test("a click opens a menu at the pointer that does the same", async ({ page }) => {
  await open(page);
  const box = await files(page).boundingBox();
  if (!box) throw new Error("The line has no box");
  await page.mouse.click(box.x + 4, box.y + 150);
  const menu = page.getByRole("menu", { name: "Resize the files" });
  await expect(menu).toBeVisible();
  const at = await menu.boundingBox();
  expect(Math.abs((at?.x ?? 0) - box.x - 4)).toBeLessThan(12);
  expect(Math.abs((at?.y ?? 0) - box.y - 150)).toBeLessThan(12);
  await page.getByRole("menuitem", { name: "Make larger" }).click();
  await expect.poll(() => widths(page)).toEqual([250, 250, 300]);
  await page.keyboard.press("Escape");
  await expect(files(page)).toBeFocused();
});

test("follows the pointer and the arrows from right to left", async ({ page }) => {
  await open(page, { dir: "rtl" });
  await drag(page, -100);
  await expect.poll(() => widths(page)).toEqual([300, 200, 300]);
  await files(page).press("ArrowLeft");
  await expect.poll(() => widths(page)).toEqual([310, 190, 300]);
});

test("stands under each other where it is narrow, without lines to drag", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Narrow" }).click();
  await expect(files(page)).toBeHidden();
  const code = page.getByText("Code");
  const [above, below] = [
    await page.getByRole("link", { name: "A file" }).boundingBox(),
    await code.boundingBox(),
  ];
  expect(below?.y).toBeGreaterThan(above?.y ?? 0);
  // Whole: the group scrolls, and not a panel in it.
  expect(await code.evaluate((el) => el.parentElement?.clientHeight)).toBe(300);
});

test("knows its sizes once a hidden page is shown", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Show" }).click();
  const line = page.getByRole("separator", { name: "Resize the hidden one" });
  await expect(line).toHaveAttribute("aria-valuenow", "100");
  await line.press("ArrowRight");
  await expect(line).toHaveAttribute("aria-valuenow", "110");
});

test("a panel that scrolls can be reached with Tab and has a name", async ({ page }) => {
  await open(page);
  await files(page).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("group", { name: "code" })).toBeFocused();
});
