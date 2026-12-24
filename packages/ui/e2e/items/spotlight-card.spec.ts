import { expect, type Locator, test } from "@playwright/test";
import { itemPage, testEffectPage, worstContrast } from "./page.js";

// Firefox asks the machine for its mouse, and one that runs tests may have none: 6 is a mouse that hovers.
test.use({
  launchOptions: {
    firefoxUserPrefs: { "ui.primaryPointerCapabilities": 6, "ui.allPointerCapabilities": 6 },
  },
});

const { open } = itemPage("spotlight-card");
testEffectPage("spotlight-card", open, { scene: "Feature" });

const boxOf = async (root: Locator) => {
  const box = await root.boundingBox();
  if (!box) throw new Error("No box");
  return box;
};

/** Where the light is in its card, in whole px, and how bright it is drawn. */
const lamp = (root: Locator) =>
  root.locator("[data-spotlight-card-light]").evaluate((el) => {
    const at = (name: string) =>
      Math.round(
        Number.parseFloat(
          (el as HTMLElement).style.getPropertyValue(`--glowyx-spotlight-card-${name}`),
        ),
      );
    return { x: at("x"), y: at("y"), light: Number(getComputedStyle(el).opacity) };
  });

/** The middle of something in the card, in whole px from the card's corner. */
const middleOf = async (piece: Locator, root: Locator) => {
  const [a, b] = [await boxOf(piece), await boxOf(root)];
  return { x: a.x + a.width / 2 - b.x, y: a.y + a.height / 2 - b.y };
};

async function expectLampAt(root: Locator, x: number, y: number) {
  await expect
    .poll(async () => {
      const now = await lamp(root);
      return Math.abs(now.x - x) <= 1.5 && Math.abs(now.y - y) <= 1.5 && now.light > 0.99;
    })
    .toBe(true);
}

test("two cards share the light from the gap between them", { tag: "@engines" }, async ({
  page,
}) => {
  const first = await open(page, "Row");
  const second = page.locator("[data-glowyx-spotlight-card]").nth(1);
  const { x, y, width } = await boxOf(first);
  await page.mouse.move(x + width + 12, y + 50);
  await expectLampAt(first, width + 12, 50);
  await expectLampAt(second, -12, 50);
});

test("goes out once it is scrolled further than its reach from a still pointer", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Row");
  await root.hover();
  await expect.poll(async () => (await lamp(root)).light).toBeGreaterThan(0.99);
  await page.mouse.wheel(0, 600);
  await expect.poll(async () => (await lamp(root)).light).toBe(0);
});

test("Tab brings the light to what has the focus", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Row");
  const button = page.getByRole("button");
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  const { x, y } = await middleOf(button, root);
  await expectLampAt(root, x, y);
});

test("a click on a button leaves the light at the pointer, and one in a field moves it there", {
  tag: "@engines",
}, async ({ page }) => {
  const first = await open(page, "Row");
  const button = await boxOf(page.getByRole("button"));
  const card = await boxOf(first);
  await page.mouse.click(button.x + 16, button.y + 12);
  await expect(page.getByRole("button")).toHaveText("Try it (1)");
  await page.waitForTimeout(400);
  await expectLampAt(first, button.x + 16 - card.x, button.y + 12 - card.y);

  const second = page.locator("[data-glowyx-spotlight-card]").nth(1);
  const field = page.getByRole("textbox");
  const place = await boxOf(field);
  await page.mouse.click(place.x + 6, place.y + 6);
  const { x, y } = await middleOf(field, second);
  await expectLampAt(second, x, y);
  const other = await boxOf(second);
  await page.mouse.move(other.x + 30, other.y + 30);
  await expectLampAt(second, 30, 30);
});

test("a card that its own button pushes down is lit under the pointer again", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Changes");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  // It looks where it is four times a second at most.
  await page.waitForTimeout(300);
  const { x, y } = await boxOf(root);
  await page.mouse.move(x + 100, y + 50);
  await page.mouse.move(x + 110, y + 55);
  await expectLampAt(root, 110, 55);
});

test("goes out when the button that has the focus is taken away", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Changes");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const button = page.getByRole("button", { name: "Dismiss" });
  await expect(button).toBeFocused();
  await expect.poll(async () => (await lamp(root)).light).toBeGreaterThan(0.99);
  await page.keyboard.press("Enter");
  await expect(button).toHaveCount(0);
  await expect.poll(async () => (await lamp(root)).light).toBe(0);
});

test("finds what has the focus in a panel that has scrolled", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Changes");
  const root = page.locator("[data-glowyx-spotlight-card]").nth(1);
  const button = page.getByRole("button", { name: "Six" });
  await page.keyboard.press("Shift");
  await button.focus();
  await button.scrollIntoViewIfNeeded();
  const { x, y } = await middleOf(button, root);
  expect(y).toBeLessThan((await boxOf(root)).height);
  await expectLampAt(root, x, y);
});

test("a card that is one link is lit from its middle", { tag: "@engines" }, async ({
  page,
  browserName,
}) => {
  const root = await open(page, "Link");
  // WebKit's Tab leaves links out unless the reader asks for them.
  await page.keyboard.press(browserName === "webkit" ? "Shift" : "Tab");
  if (browserName === "webkit") await root.focus();
  await expect(root).toBeFocused();
  const { width, height } = await boxOf(root);
  await expectLampAt(root, width / 2, height / 2);
});

for (const [how, hydrate, reducedMotion] of [
  ["without script", "never", "no-preference"],
  ["under reduced motion", "now", "reduce"],
] as const) {
  test(`${how} the light rests at the top, for the mouse and for the keyboard`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    const root = await open(page, "Row", { hydrate });
    const light = root.locator("[data-spotlight-card-light]");
    const shows = (value: string) => expect(light).toHaveCSS("opacity", value);
    await shows("0");
    await root.hover();
    await shows("1");
    await expect(light).toHaveCSS("mask-image", /at 50% 0px/);
    await page.mouse.move(5, 5);
    await shows("0");
    await page.keyboard.press("Tab");
    await shows("1");
  });
}

for (const dark of [false, true]) {
  test(`its muted and error text stay readable under the light, ${dark ? "dark" : "light"}`, {
    tag: "@engines",
  }, async ({ page }) => {
    const root = await open(page, "Row", { dark });
    const { x, y, width, height } = await boxOf(root);
    for (const across of [0.1, 0.5, 0.9]) {
      await page.mouse.move(x + width * across, y + height / 2);
      await expectLampAt(root, width * across, height / 2);
      for (const text of ["muted-foreground", "destructive"])
        expect(
          await worstContrast(
            page,
            root.locator("[data-slot=card-content]").first(),
            `var(--${text})`,
            [0],
          ),
          text,
        ).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test("its paper takes the card's own background", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Muted");
  const paint = (el: Element) => getComputedStyle(el).backgroundColor;
  const own = await root.evaluate(paint);
  expect(await root.locator("[data-spotlight-card-paper]").evaluate(paint)).toBe(own);
  await open(page, "Feature");
  expect(own).not.toBe(await root.evaluate(paint));
});

test("prints as a plain card", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Row");
  await root.hover();
  await page.emulateMedia({ media: "print" });
  for (const piece of ["light", "paper"])
    await expect(root.locator(`[data-spotlight-card-${piece}]`)).toBeHidden();
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test.skip(({ browserName }) => browserName === "webkit", "Safari has no forced colours");

  test("is a plain card", { tag: "@engines" }, async ({ page }) => {
    const root = await open(page, "Row");
    for (const piece of ["light", "paper"])
      await expect(root.locator(`[data-spotlight-card-${piece}]`)).toBeHidden();
  });
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true });

  test("a tap on a button lights nothing, and one in a field does", { tag: "@engines" }, async ({
    page,
  }) => {
    const first = await open(page, "Row");
    await page.getByRole("button").tap();
    await page.waitForTimeout(400);
    expect((await lamp(first)).light).toBe(0);
    await page.getByRole("textbox").tap();
    const second = page.locator("[data-glowyx-spotlight-card]").nth(1);
    await expect.poll(async () => (await lamp(second)).light).toBeGreaterThan(0.99);
  });
});
