import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/list-detail.fixture");

const setWidth = (page: Page, id: string, width: number) =>
  page.getByTestId(id).evaluate((box, width) => {
    box.style.width = `${width}px`;
  }, width);

/** What moves right now, and how far a pane stands from its place. */
const sliding = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((box) =>
    box
      .getAnimations({ subtree: true })
      .map((each) => (each as CSSTransition).transitionProperty)
      .filter((property) => property === "translate" || property === "transform"),
  );

for (const [id, dir] of [
  ["plain", "ltr"],
  ["plain", "rtl"],
  ["resizable", "ltr"],
] as const) {
  test(`a visit to an entry leaves the list as it was, ${id} ${dir}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, { dir });
    const box = page.getByTestId(id);
    const list = box.getByRole("region", { name: `${id} list` });
    const content = box.getByRole("region", { name: `${id} content` });
    const entry = list.getByRole("button", { name: "Letter 20", exact: true });
    await expect(content).toHaveCount(0);
    await entry.scrollIntoViewIfNeeded();
    const place = await list.evaluate((each) => each.scrollTop);
    expect(place).toBeGreaterThan(100);

    await entry.click();
    expect(await sliding(page, id)).not.toEqual([]);
    await expect(content.getByRole("heading", { name: "Letter 20" })).toBeFocused();
    await expect(list).toHaveCount(0);
    // It fills the frame, and the browser hasn't pulled anything over to show the focus.
    await expect
      .poll(async () => {
        const [pane, frame] = [await content.boundingBox(), await box.boundingBox()];
        return pane && frame && Math.abs(pane.x - frame.x) + Math.abs(pane.width - frame.width);
      })
      .toBeLessThan(1);
    expect((await content.boundingBox())?.height).toBeGreaterThan(295);

    await content.getByRole("button", { name: "Letters" }).click();
    await expect(entry).toBeFocused();
    expect(await list.evaluate((each) => each.scrollTop)).toBe(place);
    await expect(content).toHaveCount(0);
  });
}

test("a new entry begins at its top, and one that people come back to where they left it", async ({
  page,
}) => {
  await open(page);
  const list = page.getByRole("region", { name: "plain list" });
  const content = page.getByRole("region", { name: "plain content" });
  const top = () => content.evaluate((each) => each.scrollTop);
  await list.getByRole("button", { name: "Letter 1", exact: true }).click();
  await content.evaluate((each) => {
    each.scrollTop = 300;
  });
  await expect.poll(top).toBe(300);
  await page.keyboard.press("Escape");
  await list.getByRole("button", { name: "Letter 2", exact: true }).click();
  await expect.poll(top).toBe(0);
  await page.keyboard.press("Escape");
  await list.getByRole("button", { name: "Letter 1", exact: true }).click();
  await expect.poll(top).toBe(300);
});

test("a deep link and a change of width never slide, and Tab stays in what is shown", async ({
  page,
}) => {
  await open(page);
  const list = page.getByRole("region", { name: "deep list" });
  const content = page.getByRole("region", { name: "deep content" });
  await expect(content.getByRole("heading", { name: "Letter 30" })).toBeVisible();
  await expect(list).toHaveCount(0);
  await expect(page.locator("body")).toBeFocused();

  const back = content.getByRole("button", { name: "Letters" });
  await setWidth(page, "deep", 900);
  await expect(list).toBeVisible();
  await expect(content).toBeVisible();
  await expect(back).toBeHidden();
  expect(await sliding(page, "deep")).toEqual([]);

  // The list goes away while it has the focus, so the focus goes to what is left.
  await list.getByRole("button", { name: "Letter 3", exact: true }).focus();
  await setWidth(page, "deep", 400);
  await expect(content.getByRole("heading")).toBeFocused();
  expect(await sliding(page, "deep")).toEqual([]);
  await page.keyboard.press("Shift+Tab");
  await expect(back).toBeFocused();
  await content.getByRole("link").focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("region", { name: "resizable list" })).toBeFocused();
});

test("the line between the two is dragged where there is room, and gone where there isn't", async ({
  page,
}) => {
  await open(page);
  const line = page.getByRole("separator", { name: "Resize the list" });
  await expect(line).toHaveCount(0);
  await setWidth(page, "resizable", 900);
  await expect(line).toBeVisible();
  const list = page.getByRole("region", { name: "resizable list" });
  const width = async () => Math.round((await list.boundingBox())?.width ?? 0);
  await expect.poll(width).toBe(200);
  await line.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(width).toBe(210);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("nothing slides", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Letter 1", exact: true }).first().click();
    expect(await sliding(page, "plain")).toEqual([]);
    await expect(page.getByRole("region", { name: "plain content" })).toBeVisible();
  });
});
