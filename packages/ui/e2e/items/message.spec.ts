import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/message.fixture");

const contentOf = (page: Page, id: string) =>
  page.getByTestId(id).locator("[data-slot=message-content]");

async function boxOf(page: Page, id: string) {
  const box = await contentOf(page, id).boundingBox();
  if (!box) throw new Error(`${id} isn't drawn`);
  return box;
}

test("a word of 200 letters breaks and doesn't widen the page at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const column = await page.getByTestId("long").boundingBox();
  expect((await boxOf(page, "long")).width).toBeCloseTo((column?.width ?? 0) * 0.8, 0);
});

test("each line of a text begins at the side its language begins at", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const [arabic, english] = await contentOf(page, "arabic").evaluate((el) => {
    const text = el.firstChild as Text;
    const box = el.getBoundingClientRect();
    return [0, text.data.indexOf("Yes")].map((from) => {
      const range = document.createRange();
      range.setStart(text, from);
      range.setEnd(text, from + 3);
      const line = range.getBoundingClientRect();
      return { left: line.left - box.left, right: box.right - line.right };
    });
  });
  expect(arabic?.right).toBeLessThan(1);
  expect(english?.left).toBeLessThan(1);
});

for (const variant of ["plain", "bubble"]) {
  test(`an empty ${variant} answer is as high as one with its first word`, async ({ page }) => {
    await open(page);
    const empty = await boxOf(page, `${variant}-empty`);
    expect(empty.height).toBeGreaterThan(20);
    expect(empty.height).toBeCloseTo((await boxOf(page, `${variant}-first`)).height, 0);
  });
}

test("a message that is done and has no words draws no empty bubble", async ({ page }) => {
  await open(page);
  await expect(contentOf(page, "picture")).toBeHidden();
});

test("the actions show under the pointer, with the focus, and at the last message", async ({
  page,
}) => {
  await open(page);
  const footer = (id: string) => page.getByTestId(id).locator("[data-slot=message-footer]");
  await expect(footer("second")).toHaveCSS("opacity", "1");
  await expect(footer("first")).toHaveCSS("opacity", "0");
  const height = (await page.getByTestId("first").boundingBox())?.height;

  await contentOf(page, "first").hover();
  await expect(footer("first")).toHaveCSS("opacity", "1");
  expect((await page.getByTestId("first").boundingBox())?.height).toBe(height);
  await page.mouse.move(0, 0);
  await expect(footer("first")).toHaveCSS("opacity", "0");

  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Copy first" })).toBeFocused();
  await expect(footer("first")).toHaveCSS("opacity", "1");
});

test("Failed is only heard beside a notice that says more", async ({ page }) => {
  await open(page);
  const status = (id: string) => page.getByTestId(id).locator("[data-slot=message-status]");
  const widthOf = async (id: string) => (await status(id).boundingBox())?.width;
  await expect(status("explained")).toHaveText("Failed");
  expect(await widthOf("explained")).toBe(1);
  // This notice is about something else.
  expect(await widthOf("unexplained")).toBeGreaterThan(30);
});

test("a follow-up keeps in line and has no avatar", async ({ page }) => {
  await open(page);
  expect((await boxOf(page, "second")).x).toBe((await boxOf(page, "first")).x);
  await expect(page.getByTestId("second").locator("[data-slot=message-avatar]")).toBeHidden();
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`${dir}: the user's own stand at the end, with the small corner there`, async ({ page }) => {
    await open(page);
    await page.evaluate((to) => {
      document.documentElement.dir = to;
    }, dir);
    const column = await page.getByTestId("mine").boundingBox();
    const right = (box: { x: number; width: number }) =>
      Math.abs(box.x + box.width - (column?.x ?? 0) - (column?.width ?? 0)) < 1;
    expect(right(await boxOf(page, "mine"))).toBe(dir === "ltr");
    expect(right(await boxOf(page, "column"))).toBe(dir === "rtl");
    const corners = await contentOf(page, "mine").evaluate((el) => {
      const { borderTopLeftRadius, borderTopRightRadius } = getComputedStyle(el);
      return [borderTopLeftRadius, borderTopRightRadius].map(Number.parseFloat);
    });
    const [small, large] = dir === "ltr" ? [corners[1], corners[0]] : corners;
    expect(small).toBeLessThan(large ?? 0);
  });
}
