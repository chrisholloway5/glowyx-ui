import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("password-strength");
const everywhere = { tag: "@engines" };

const input = (page: Page) => page.getByRole("textbox", { name: "New password" });
const meter = (page: Page) => page.getByRole("meter", { name: "Password strength" });
const line = (page: Page) => page.locator("[data-slot=password-strength-advice]");
const rule = (page: Page, name: string) => page.getByRole("listitem").filter({ hasText: name });
const box = async (locator: ReturnType<Page["locator"]>) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
};
const setWidth = (page: Page, width: number) =>
  page.getByTestId("box").evaluate((node, width) => {
    node.style.width = `${width}px`;
  }, width);

const levels = [
  ["password", "Very weak"],
  ["kitchen", "Weak"],
  ["blue carpet", "Fair"],
  ["bowl lamp river", "Good"],
  ["correct horse battery staple", "Strong"],
] as const;

test(
  "nothing below it moves, from the first letter to the last level",
  everywhere,
  async ({ page }) => {
    await open(page, "Basic");
    const below = page.getByRole("button", { name: "Reset" });
    for (const width of [400, 288]) {
      await setWidth(page, width);
      const calm = (await box(below)).y;
      await expect(line(page)).toHaveText("Three or four words do well.");
      await expect(meter(page)).toHaveCount(0);
      for (const [password, level] of levels) {
        await input(page).fill(password);
        await expect(meter(page)).toHaveAttribute("aria-valuetext", level);
        await expect(line(page)).toContainText(level);
        expect((await box(below)).y, `${level}, ${width}px`).toBe(calm);
      }
      await input(page).fill("");
      await expect(meter(page)).toHaveCount(0);
    }
  },
);

test(
  "as many bars are filled as the level says, as wide as the field",
  everywhere,
  async ({ page }) => {
    await open(page, "Basic");
    const track = page.locator("[data-slot=meter-track]");
    const pieces = page.locator("[data-slot=meter-piece]");
    const fills = page.locator("[data-slot=meter-indicator]");
    expect((await box(track)).width).toBeCloseTo((await box(page.getByTestId("box"))).width, 0);
    await expect(pieces).toHaveCount(4);
    const [first, second] = [await box(pieces.nth(0)), await box(pieces.nth(1))];
    expect(second.x - first.right).toBeCloseTo(4, 0);
    expect(first.height).toBeCloseTo(6, 0);
    for (const [i, [password]] of levels.entries()) {
      await input(page).fill(password);
      await expect(fills).toHaveCount(Math.max(1, i));
    }
    await expect.poll(async () => (await box(fills.nth(3))).width).toBeCloseTo(first.width, 0);
  },
);

test(
  "judges what was typed before React took over, and nothing jumps then",
  everywhere,
  async ({ page }) => {
    for (const width of [320, 800]) {
      await page.setViewportSize({ width, height: 600 });
      await open(page, "Basic", { hydrate: 600 });
      const below = page.getByRole("button", { name: "Reset" });
      const before = (await box(below)).y;
      await input(page).pressSequentially("kitchen");
      await expect(line(page)).toHaveText("Three or four words do well.");
      await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
      await expect(line(page)).toHaveText("Weak. Add another word or two.");
      expect((await box(below)).y, `${width}px`).toBe(before);
    }
  },
);

test("knows a password that is there from the start, and what a reset leaves", async ({ page }) => {
  await open(page, "Prefilled");
  await expect(line(page)).toContainText("Very weak");
  await input(page).fill("correct horse battery staple");
  await expect(line(page)).toHaveText("Strong");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(line(page)).toContainText("Very weak");
});

test("keeps the password out of the page", everywhere, async ({ page }) => {
  await open(page, "Rules");
  await input(page).pressSequentially("zebra canoe");
  await page.getByRole("button", { name: "Show password" }).click();
  await input(page).pressSequentially("7");
  await expect(line(page)).toContainText("Good");
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.documentElement.outerHTML)).not.toMatch(/zebra|canoe/);
  const kept = await page.evaluate(() =>
    JSON.stringify([{ ...localStorage }, { ...sessionStorage }]),
  );
  expect(kept).not.toMatch(/zebra|canoe/);
});

test("a rule turns red when the field is left, and not before", everywhere, async ({ page }) => {
  await open(page, "Rules");
  const digit = rule(page, "A digit");
  const color = () => digit.evaluate((node) => getComputedStyle(node).color);
  const calm = await color();
  await input(page).fill("zebra canoe 7");
  await expect(digit).toHaveText("A digit, met");
  await page.keyboard.press("Backspace");
  await expect(digit).toHaveText("A digit, not met");
  expect(await color()).toBe(calm);
  // The button that shows the password belongs to the field.
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Show password" })).toBeFocused();
  expect(await color()).toBe(calm);
  await page.keyboard.press("Tab");
  await expect.poll(color).not.toBe(calm);
  await input(page).pressSequentially("7");
  await expect(digit).toHaveText("A digit, met");
  await expect.poll(color).toBe(calm);
});

test("puts two rules beside each other where there is room, and no more", async ({ page }) => {
  await open(page, "Rules");
  const place = async (name: string) => box(rule(page, name));
  const [first, second, third] = ["At least 8 characters", "A digit", "A space"];
  for (const width of [400, 900]) {
    await setWidth(page, width);
    expect((await place(second)).y, `${width}px`).toBeCloseTo((await place(first)).y, 0);
    expect((await place(third)).y, `${width}px`).toBeGreaterThan((await place(first)).bottom);
  }
  await setWidth(page, 280);
  expect((await place(second)).y).toBeGreaterThan((await place(first)).bottom);
});

test("long words break, and nothing sticks out of a narrow box", async ({ page }) => {
  await open(page, "LongWords");
  for (const password of ["", "password"]) {
    await page.locator("input").fill(password);
    for (const width of [480, 320, 220]) {
      await setWidth(page, width);
      const room = await box(page.getByTestId("box"));
      const out = await page
        .getByTestId("box")
        .evaluate(
          (node, right) =>
            [...node.querySelectorAll("[data-slot]")]
              .filter((part) => part.getBoundingClientRect().right > right + 0.5)
              .map((part) => part.getAttribute("data-slot")),
          room.right,
        );
      expect(out, `${width}px`).toEqual([]);
    }
  }
});

test("isn't squeezed to nothing beside a title", async ({ page }) => {
  await open(page, "InARow");
  await page.getByTestId("row").evaluate((node) => {
    node.style.width = "max-content";
  });
  expect((await box(page.locator("[data-slot=meter-track]"))).width).toBeGreaterThan(120);
});

test("fills from the right on a page that reads from there", async ({ page }) => {
  await open(page, "Basic", { dir: "rtl" });
  await input(page).fill("kitchen");
  const track = await box(page.locator("[data-slot=meter-track]"));
  const fill = page.locator("[data-slot=meter-indicator]");
  await expect.poll(async () => (await box(fill)).right).toBeCloseTo(track.right, 0);
});

test.describe("with forced colours", () => {
  test.use({ forcedColors: "active" });

  test("a level can be told by its bars, and a rule by its mark", async ({ page }) => {
    await open(page, "Rules");
    await input(page).fill("blue carpet");
    const color = (slot: string) =>
      page
        .locator(`[data-slot=${slot}]`)
        .first()
        .evaluate((node) => getComputedStyle(node).backgroundColor);
    expect(await color("meter-indicator")).not.toBe(await color("meter-piece"));
    await expect(rule(page, "A space").locator("svg")).toBeVisible();
    await expect(rule(page, "A digit").locator("svg")).toHaveCount(0);
  });
});
