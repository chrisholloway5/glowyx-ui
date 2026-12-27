import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/search-field.fixture", "body{margin:0}");

test("the shortcut goes to the field that shows, and selects its text", async ({ page }) => {
  await openPage(page);
  const orders = page.getByRole("searchbox", { name: "Orders" });
  await page.keyboard.press("/");
  await expect(orders).toBeFocused();
  await page.keyboard.type("Tea/pot");
  await expect(orders).toHaveValue("Tea/pot");
});

test("nothing moves when it is filled, and the browser's own cross isn't there", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  for (const [name, height] of [
    ["Orders", 40],
    ["Narrow", 40],
  ] as const) {
    const input = page.getByRole("searchbox", { name });
    const frame = page.locator("[data-slot=search-field]", { has: input });
    await input.fill("");
    const empty = [await input.boundingBox(), await frame.boundingBox()];
    expect(empty[1]?.height).toBe(height);
    await input.fill("A teapot with a long name");
    expect([await input.boundingBox(), await frame.boundingBox()]).toEqual(empty);
    await expect(frame.getByRole("button")).toHaveCount(1);
    await expect(frame.locator("kbd")).toBeHidden();
    await frame.getByRole("button", { name: "Clear search" }).click();
    await expect(input).toHaveValue("");
    await expect(input).toBeFocused();
    await expect(frame.getByRole("button")).toHaveCount(0);
  }
});

test("Escape clears first, and closes the dialog around it only then", async ({ page }) => {
  await openPage(page);
  await page.getByRole("button", { name: "Add a person" }).click();
  const people = page.getByRole("searchbox", { name: "People" });
  await people.fill("Ada");
  await page.keyboard.press("Escape");
  await expect(people).toHaveValue("");
  await expect(people).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("what is typed before the page wakes up stays, and is looked for", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const field = page.getByRole("searchbox", { name: "Late" });
  await field.pressSequentially("teapot");
  // Without a press, which would take the focus and the place in the text.
  await page
    .getByRole("button", { name: "Wake up" })
    .evaluate((button: HTMLButtonElement) => button.click());
  await expect(page.locator("output")).toHaveText("teapot");
  await expect(field).toBeFocused();
  await page.keyboard.type("s");
  await expect(field).toHaveValue("teapots");
  await expect(page.locator("output")).toHaveText("teapots");
});

const openBars = fixture("../items/search-field-in-bar.fixture", "body{margin:0}");
const at = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

/** Chrome goes to the place that a bar has in the page when a script gives the focus to something in it. */
test("in a bar that sticks the page stays where it is, whatever leads to the field", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 640 });
  await openBars(page);
  const site = page.getByRole("searchbox", { name: "Site" });
  // With the mouse itself: Playwright's own click scrolls the page in WebKit.
  const press = async (target: Locator) => {
    const box = await target.boundingBox();
    if (!box) throw new Error("not there");
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  };
  const ways: [string, Locator, () => Promise<void>][] = [
    ["the shortcut", site, () => page.keyboard.press("/")],
    ["the cross", site, () => press(page.getByRole("button", { name: "Clear search" }))],
    ["the sign", page.getByLabel("Price"), () => press(page.getByText("$"))],
    [
      "the button that unfolds",
      page.getByRole("searchbox", { name: "Orders" }),
      () => press(page.getByRole("button", { name: "Orders" })),
    ],
  ];
  for (const [name, field, go] of ways) {
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
      window.scrollTo(0, 900);
    });
    await expect.poll(() => at(page)).toBe(900);
    await go();
    await expect(field, name).toBeFocused();
    await page.waitForTimeout(100);
    expect.soft(await at(page), name).toBe(900);
  }
});

test("the shortcut still brings a field into view that is out of sight, or behind a bar", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 640 });
  await openBars(page);
  const field = page.getByRole("searchbox", { name: "Far down" });
  const bar = page.getByRole("banner");
  const clear = async () => {
    const [box, top] = [await field.boundingBox(), await bar.boundingBox()];
    return (box?.y ?? 0) >= (top?.height ?? 0) && (box?.y ?? 0) + (box?.height ?? 0) <= 640;
  };
  await page.keyboard.press("Control+k");
  await expect(field).toBeFocused();
  await expect.poll(clear).toBe(true);
  await field.evaluate((input) => {
    input.blur();
    window.scrollBy(0, input.getBoundingClientRect().top - 10);
  });
  await expect.poll(clear).toBe(false);
  await page.keyboard.press("Control+k");
  await expect.poll(clear).toBe(true);
});
