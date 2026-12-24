import { expect, type Page, test } from "@playwright/test";
import { computedColor, fixture } from "../support.js";

const openPage = fixture("../items/input-group.fixture");

const box = async (page: Page, testId: string) => {
  const found = await page.getByTestId(testId).boundingBox();
  if (!found) throw new Error(`${testId} isn't drawn`);
  return found;
};
const setWidth = (page: Page, width: number) =>
  page.getByTestId("box").evaluate((element, px) => {
    element.style.width = `${px}px`;
  }, width);

test("a group is as high as an Input, with a button and a select in it", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  for (const [size, height] of [
    ["sm", 32],
    ["md", 40],
    ["lg", 44],
  ] as const) {
    expect((await box(page, `group ${size}`)).height, size).toBeCloseTo(height, 1);
    const plain = await page.getByLabel(`Plain ${size}`).boundingBox();
    expect(plain?.height, size).toBeCloseTo(height, 1);
    expect((await box(page, `group ${size}`)).width).toBeCloseTo(plain?.width ?? 0, 1);
  }
});

test("a long text goes above the input rather than squeezing it", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const input = page.getByLabel("Long");
  const text = page.getByText("https://a-very-long-name.example/");
  const place = async () => ({ input: await input.boundingBox(), text: await text.boundingBox() });
  const wide = await place();
  expect(wide.text?.y).toBeLessThan((wide.input?.y ?? 0) + (wide.input?.height ?? 0));
  expect(wide.input?.x).toBeGreaterThan((wide.text?.x ?? 0) + (wide.text?.width ?? 0));
  await setWidth(page, 260);
  const narrow = await place();
  expect((narrow.text?.y ?? 0) + (narrow.text?.height ?? 0)).toBeLessThanOrEqual(
    narrow.input?.y ?? 0,
  );
  // Both begin on one line, and the input has all the width.
  expect(narrow.input?.x).toBeCloseTo(narrow.text?.x ?? 0, 1);
  expect(narrow.input?.width).toBeGreaterThan(200);
  await setWidth(page, 120);
  expect((await input.boundingBox())?.width).toBeGreaterThanOrEqual(90);
  const frame = await box(page, "long");
  const cut = await text.boundingBox();
  expect((cut?.x ?? 0) + (cut?.width ?? 0)).toBeLessThanOrEqual(frame.x + frame.width);
});

test("the frame shows the focus of its input, which draws nothing itself", async ({ page }) => {
  await openPage(page);
  await page.getByText("Markdown").click();
  const textarea = page.getByLabel("Message");
  await expect(textarea).toBeFocused();
  await expect(page.getByTestId("message")).toHaveCSS(
    "border-top-color",
    await computedColor(page, "var(--ring)"),
  );
  await expect(textarea).toHaveCSS("outline-style", "none");
  await expect(textarea).toHaveCSS("box-shadow", "none");
  // Written before the textarea, and still below it.
  const above = await textarea.boundingBox();
  const bar = await page.getByText("Markdown").boundingBox();
  expect(bar?.y).toBeGreaterThanOrEqual((above?.y ?? 0) + (above?.height ?? 0));
  expect(bar?.x).toBeCloseTo(above?.x ?? 0, 1);
});
