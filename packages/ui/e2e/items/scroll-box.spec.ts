import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/scroll-box.fixture");

test("joins the Tab order when its content grows, and the arrow keys scroll it", async ({
  page,
}) => {
  await open(page);
  const box = page.getByTestId("growing");
  await expect(box).not.toHaveAttribute("tabindex");
  await page.getByRole("button", { name: "Change" }).click();
  await expect(box).toHaveAttribute("tabindex", "0");
  await page.keyboard.press("Tab");
  await expect(box).toBeFocused();
  expect(await box.evaluate((el) => getComputedStyle(el).outlineWidth)).toBe("3px");
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => box.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await expect(box).not.toHaveAttribute("data-start");
});

test("keeps the focus when everything fits again", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const box = page.getByTestId("growing");
  await page.getByRole("button", { name: "Change" }).click();
  await expect(box).toHaveAttribute("tabindex", "0");
  await page.getByRole("button", { name: "Shorten soon" }).click();
  await box.focus();
  await expect(box).not.toHaveAttribute("data-overflows");
  await expect(box).toBeFocused();
  await box.blur();
  await expect(box).not.toHaveAttribute("tabindex");
});

for (const dir of ["ltr", "rtl"]) {
  test(`brings an element into sight without moving the page, ${dir}`, async ({ page }) => {
    await open(page);
    const box = page.getByTestId(`reveal-${dir}`);
    const [outer, inner] = await Promise.all([
      box.boundingBox(),
      box.locator("[aria-current]").boundingBox(),
    ]);
    // In the middle: 50px of room on either side.
    expect((inner?.x ?? 0) - (outer?.x ?? 0)).toBeCloseTo(50, 0);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });
}

test("finds each content where the reader left it", async ({ page }) => {
  await open(page);
  const box = page.getByTestId("files");
  const place = () => box.evaluate((el) => [el.scrollLeft, el.scrollTop]);
  await box.evaluate((el) => el.scrollTo(120, 700));
  await expect.poll(place).toEqual([120, 700]);
  // A frame, in which the browser tells of the scrolling.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done))));
  await page.getByRole("button", { name: "two.ts" }).click();
  await expect.poll(place).toEqual([0, 0]);
  await page.getByRole("button", { name: "one.ts" }).click();
  await expect.poll(place).toEqual([120, 700]);
});

test("puts a content in its place that came while the box was hidden", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const box = page.getByTestId("files");
  const place = () => box.evaluate((el) => [el.scrollLeft, el.scrollTop]);
  const press = (name: string) => page.getByRole("button", { name }).click();
  const frame = () =>
    page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done))));
  await box.evaluate((el) => el.scrollTo(120, 300));
  await frame();
  await press("Fold");
  await expect(box).toBeHidden();
  await press("two.ts");
  await press("Fold");
  await expect(box).toBeVisible();
  await frame();
  expect(await place()).toEqual([0, 0]);
  await box.evaluate((el) => el.scrollTo(40, 200));
  await frame();
  await press("Fold");
  await press("one.ts");
  await press("Fold");
  await expect.poll(place).toEqual([120, 300]);
  // And each is still where it was left.
  await press("two.ts");
  await expect.poll(place).toEqual([40, 200]);
});

test("finds a content again that goes in the moment that it scrolls", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const box = page.getByTestId("files");
  const place = () => box.evaluate((el) => [el.scrollLeft, el.scrollTop]);
  // Both before the next frame, in which the browser tells of the scrolling.
  await box.evaluate((el) => {
    el.scrollTo(120, 700);
    const buttons = [...document.querySelectorAll("button")];
    buttons.find((button) => button.textContent === "two.ts")?.click();
  });
  await expect(box).toHaveText("two.ts");
  expect(await place()).toEqual([0, 0]);
  await page.getByRole("button", { name: "one.ts" }).click();
  await expect.poll(place).toEqual([120, 700]);
});

test("finds a content again that goes while the box is hidden", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const box = page.getByTestId("files");
  const place = () => box.evaluate((el) => [el.scrollLeft, el.scrollTop]);
  const show = (display: string) =>
    box.evaluate((el, display) => {
      el.style.display = display;
    }, display);
  await box.evaluate((el) => {
    const told = new Promise((done) => el.addEventListener("scroll", done, { once: true }));
    el.scrollTo(120, 700);
    return told;
  });
  // As in a tab panel that closes. A hidden box says that it is at its start.
  await show("none");
  expect(await place()).toEqual([0, 0]);
  await page.getByRole("button", { name: "two.ts" }).click();
  await expect(box).toHaveText("two.ts");
  await show("");
  await page.getByRole("button", { name: "one.ts" }).click();
  await expect.poll(place).toEqual([120, 700]);
});
