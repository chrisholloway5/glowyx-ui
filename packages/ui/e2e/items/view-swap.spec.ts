import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage, testEffectPage } from "./page.js";

const everywhere = { tag: "@engines" };
const { open } = itemPage("view-swap");
testEffectPage("view-swap", open, { scene: "Plain" });

const go = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const left = (view: Locator) => view.evaluate((el) => el.getBoundingClientRect().left);
const height = (view: Locator) => view.evaluate((el) => el.getBoundingClientRect().height);
const panels = (root: Locator) => root.locator("[data-view-swap-panel]");
/** Puts everything that moves at a share of its way, and holds it there. */
const holdAt = (root: Locator, share: number) =>
  root.evaluate((el, share) => {
    for (const animation of el.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = Number(animation.effect?.getComputedTiming().endTime) * share;
    }
  }, share);

for (const dir of ["ltr", "rtl"] as const) {
  test(
    `forward the new view comes from the end, back from the start: ${dir}`,
    everywhere,
    async ({ page }) => {
      const root = await open(page, "Slow", { dir });
      const home = await left(page.getByTestId("one"));
      /** How far a view is from its place, towards the end of the line. */
      const off = async (name: string) =>
        ((await left(page.getByTestId(name))) - home) * (dir === "ltr" ? 1 : -1);
      await go(page, "two");
      await holdAt(root, 0.1);
      expect(await off("two")).toBeGreaterThan(2);
      expect(await off("one")).toBeLessThan(-0.5);
      // Turned round on the way, both go back to where they came from.
      await go(page, "one");
      await holdAt(root, 0.1);
      expect(await off("two")).toBeGreaterThan(2);
      expect(await off("one")).toBeLessThan(0);
      await holdAt(root, 0.99999);
      expect(Math.abs(await off("one"))).toBeLessThan(1);
      await expect(panels(root)).toHaveCount(2);
    },
  );
}

test(
  "the box goes to the height of the new view, and the old one takes no room",
  everywhere,
  async ({ page }) => {
    const root = await open(page, "Slow");
    await go(page, "two");
    await holdAt(root, 0);
    expect(await height(root)).toBeCloseTo(100, 0);
    await holdAt(root, 0.99999);
    expect(await height(root)).toBeCloseTo(260, 0);
    await go(page, "three");
    await holdAt(root, 0.99999);
    expect(await height(root)).toBeCloseTo(160, 0);
  },
);

test(
  "the view that leaves is gone after its time, and one is left after fast presses",
  everywhere,
  async ({ page }) => {
    const root = await open(page, "Plain");
    await go(page, "two");
    await expect(panels(root)).toHaveCount(1);
    await expect(page.getByTestId("two")).toBeVisible();
    await page.evaluate(async () => {
      const buttons = [...document.querySelectorAll("button")];
      for (const name of ["three", "one", "two", "one"]) {
        buttons.find((button) => button.textContent === name)?.click();
        await new Promise((resolve) => setTimeout(resolve, 30));
      }
    });
    await expect(panels(root)).toHaveCount(1);
    await expect(page.getByTestId("one")).toBeVisible();
    await expect(page.getByTestId("one")).toHaveCSS("opacity", "1");
    expect(await height(root)).toBeCloseTo(100, 0);
  },
);

test("nothing that moves gives a page or a box a scrollbar", everywhere, async ({ page }) => {
  await open(page, "Boxes");
  /** The boxes in which there is something to scroll to. */
  const scrolling = () =>
    page
      .locator("[data-testid]")
      .evaluateAll((boxes) =>
        boxes
          .filter((el) => el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight)
          .map((el) => el.getAttribute("data-testid")),
      );
  expect(await scrolling()).toEqual([]);
  for (const way of ["forward", "back"]) {
    await page.getByRole("button", { name: "Turn" }).click();
    await expect(page.locator("[data-ending-style]")).toHaveCount(6);
    for (const share of [0, 0.3, 0.9]) {
      await holdAt(page.locator("body"), share);
      expect(await scrolling(), `${way}, ${share}`).toEqual([]);
    }
    // The view that leaves goes long before the other one is in its place.
    await page.evaluate(() => {
      for (const animation of document.getAnimations()) {
        const { target } = animation.effect as KeyframeEffect;
        if (target?.hasAttribute("data-ending-style")) animation.finish();
      }
    });
    await expect(page.locator("[data-ending-style]")).toHaveCount(0);
    for (const share of [0.05, 0.4]) {
      await holdAt(page.locator("body"), share);
      expect(await scrolling(), `${way} alone, ${share}`).toEqual([]);
    }
    await page.evaluate(() => {
      for (const animation of document.getAnimations()) animation.finish();
    });
    await expect(page.locator("[data-moving]")).toHaveCount(0);
  }
});

test("the margins of a view count for the height it begins from", everywhere, async ({ page }) => {
  const root = await open(page, "Margins");
  const before = await height(root);
  await go(page, "two");
  await holdAt(root, 0);
  expect(await height(root)).toBeCloseTo(before, 0);
});

test("a change out of sight leaves the box as high as its view", everywhere, async ({ page }) => {
  const root = await open(page, "OutOfSight");
  await go(page, "two");
  await page.getByRole("button", { name: "Show" }).click();
  await expect(page.getByText("two").last()).toBeVisible();
  expect(await height(root)).toBeCloseTo(260, 0);
});

test(
  "the focus goes to the new view only when it was in the old one",
  everywhere,
  async ({ page }) => {
    await open(page, "Inside");
    await page.getByRole("button", { name: "Go on" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("two")).toBeFocused();
    await expect(page.getByTestId("two")).toHaveCSS("outline-style", "none");
    const three = page.getByRole("button", { name: "three" });
    await three.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("two")).toHaveCount(0);
    await expect(three).toBeFocused();
  },
);

test(
  "a choice from a list that ends its view leaves the focus in the next one",
  everywhere,
  async ({ page }) => {
    const root = await open(page, "AfterAChoice");
    await page.getByRole("combobox", { name: "Country" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("option", { name: "Norway" })).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(panels(root)).toHaveCount(1);
    await expect(page.getByRole("listbox")).toHaveCount(0);
    await expect(page.getByTestId("street")).toBeFocused();
  },
);

test("in a dialog the focus never leaves it", everywhere, async ({ page }) => {
  await open(page, "InADialog");
  const trigger = page.getByRole("button", { name: "Sign up" });
  await trigger.click();
  await page.getByRole("button", { name: "Go on" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("city")).toBeFocused();
  // Both are on the page, and only one can be reached.
  await expect(page.locator("[data-view-swap-panel]")).toHaveCount(2);
  await expect(page.getByRole("textbox")).toHaveCount(1);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("textbox", { name: "City" })).toBeFocused();
  for (const _ of ["Go back", "Close", "City", "Go back"]) {
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() =>
        document.activeElement?.closest("[role=dialog],[inert]")?.getAttribute("role"),
      ),
    ).toBe("dialog");
  }
  // Turned round while it still leaves, and closed on the way.
  await page.getByRole("button", { name: "Go back" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("name")).toBeFocused();
  await expect(page.getByTestId("city")).toHaveAttribute("inert");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test.describe("as high as the highest", () => {
  test(
    "nothing below moves, and only one view can be seen and reached",
    everywhere,
    async ({ page }) => {
      const root = await open(page, "Tallest");
      const below = () =>
        page.getByTestId("below").evaluate((el) => el.getBoundingClientRect().top);
      const top = await below();
      expect(await height(root)).toBeCloseTo(260, 0);
      await expect(page.getByRole("link")).toHaveCount(1);
      await go(page, "two");
      await holdAt(root, 0.2);
      expect(await below()).toBe(top);
      // It comes in, although it was on the page all along.
      const opacity = await page
        .getByTestId("two")
        .evaluate((el) => Number(getComputedStyle(el).opacity));
      expect(opacity).toBeGreaterThan(0);
      expect(opacity).toBeLessThan(1);
      await expect(page.getByRole("link")).toHaveCount(1);
      await expect(page.getByTestId("three")).toBeHidden();
    },
  );
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("one takes the place of the other at once", everywhere, async ({ page }) => {
    const root = await open(page, "Slow");
    const seen = await page.evaluate(async () => {
      const buttons = [...document.querySelectorAll("button")];
      buttons.find((button) => button.textContent === "two")?.click();
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const panels = [...document.querySelectorAll<HTMLElement>("[data-view-swap-panel]")];
      return panels.map((el) => [el.getAttribute("data-testid"), getComputedStyle(el).opacity]);
    });
    expect(seen).toEqual([["two", "1"]]);
    expect(await height(root)).toBeCloseTo(260, 0);
  });
});
