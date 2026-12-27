import { expect, type Page, test } from "@playwright/test";
import { itemPage, testEffectPage } from "./page.js";

// Firefox reads from the machine whether there is a mouse, and a test machine may have none.
test.use({
  launchOptions: {
    firefoxUserPrefs: { "ui.primaryPointerCapabilities": 6, "ui.allPointerCapabilities": 6 },
  },
});

const { open } = itemPage("flip-card");
testEffectPage("flip-card", open, { scene: "Plain" });

const front = (page: Page) => page.locator("[data-slot=flip-card-front]");
const back = (page: Page) => page.locator("[data-slot=flip-card-back]");
const show = (page: Page) => page.getByRole("button", { name: "Show details" });
const hide = (page: Page) => page.getByRole("button", { name: "Back to front" });
/** Lying still again, with that side up. */
const lies = async (page: Page, up: "front" | "back") => {
  await expect(page.locator("[data-turning]")).toHaveCount(0);
  await expect(front(page)).toBeVisible({ visible: up === "front" });
  await expect(back(page)).toBeVisible({ visible: up === "back" });
};
const transforms = (page: Page) =>
  page
    .locator("[data-flip-card-side]")
    .evaluateAll((all) => all.map((side) => getComputedStyle(side).transform));

test("turns by the keyboard, takes the focus along, and hides the other side from Tab", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  await open(page, "Plain");
  await show(page).focus();
  await page.keyboard.press("Enter");
  await expect(hide(page)).toBeFocused();
  await lies(page, "back");
  // No transform at rest, under which text is blurred.
  expect(await transforms(page)).toEqual(["none", "none"]);
  expect(await hide(page).evaluate((el) => el.matches(":focus-visible"))).toBe(true);
  // Safari leaves links out of Tab.
  if (browserName !== "webkit") {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "After" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(page.getByRole("link", { name: "Flour" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    expect(await front(page).evaluate((el) => el.contains(document.activeElement))).toBe(false);
  }
  await hide(page).press("Space");
  await expect(show(page)).toBeFocused();
  await lies(page, "front");
});

test("really turns, and each side is seen from the front only", { tag: "@engines" }, async ({
  page,
}) => {
  // A computer that is too busy to draw for half a second misses the turn: then it is done once more.
  await expect(async () => {
    await open(page, "Plain");
    // Pressed in here: on a busy computer half of the turn is over before a second call arrives.
    const seen = await show(page).evaluate(async (button: HTMLElement) => {
      button.click();
      const names: string[] = [];
      const side = document.querySelector("[data-slot=flip-card-front]") as HTMLElement;
      const widths: number[] = [];
      const start = performance.now();
      while (performance.now() - start < 900) {
        await new Promise(requestAnimationFrame);
        if (!side.hasAttribute("data-turning")) continue;
        widths.push(side.getBoundingClientRect().width / side.offsetWidth);
        names.push(getComputedStyle(side).backfaceVisibility);
      }
      return { narrowest: Math.min(...widths), faces: [...new Set(names)] };
    });
    expect(seen.narrowest).toBeLessThan(0.6);
    expect(seen.faces).toEqual(["hidden"]);
  }).toPass({ timeout: 25_000 });
  await lies(page, "back");
});

test("is as tall as its taller side, or as its front with a back that scrolls", {
  tag: "@engines",
}, async ({ page }) => {
  const heights = () =>
    page.evaluate(() =>
      ["[data-glowyx-flip-card]", "[data-slot=flip-card-front]", "[data-slot=flip-card-back]"].map(
        (one) => (document.querySelector(one) as HTMLElement).offsetHeight,
      ),
    );
  await open(page, "Plain");
  const [root, one, other] = await heights();
  expect([one, other]).toEqual([root, root]);
  expect(await back(page).evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0);

  await open(page, "Front");
  const [low, first, second] = await heights();
  expect(low).toBeLessThan((root as number) / 2);
  expect([first, second]).toEqual([low, low]);
  await show(page).focus();
  await page.keyboard.press("Enter");
  // Its button is out of sight at the bottom, so the side itself is read and scrolled.
  await expect(back(page)).toBeFocused();
  await lies(page, "back");
  await page.keyboard.press("ArrowDown");
  await expect.poll(() => back(page).evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
});

test("turns under a resting mouse, and follows neither one that crosses nor its own edge", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Hover");
  await page.evaluate(() => {
    const turns: string[] = [];
    Object.assign(window, { turns });
    const card = document.querySelector("[data-glowyx-flip-card]") as HTMLElement;
    new MutationObserver(() => turns.push(card.dataset.flipped === "" ? "back" : "front")).observe(
      card,
      { attributeFilter: ["data-flipped"] },
    );
  });
  const turns = () => page.evaluate(() => (window as unknown as { turns: string[] }).turns);
  const box = await root.boundingBox();
  if (!box) throw new Error("No box");
  // Near the edge, which is elsewhere in the middle of the turn.
  await page.mouse.move(box.x + 6, box.y + box.height / 2);
  await lies(page, "front");
  await expect.poll(turns).toEqual(["back"]);
  await lies(page, "back");
  await page.waitForTimeout(300);
  expect(await turns()).toEqual(["back"]);
  await page.mouse.move(box.x + 600, box.y);
  await expect.poll(turns).toEqual(["back", "front"]);
  await lies(page, "front");
});

test("turns for a press on a free part and for its owner, and leaves links alone", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Controlled");
  await page.getByRole("link", { name: "Oven" }).click();
  expect(page.url()).toContain("#front");
  await lies(page, "front");
  await page.getByText("Bread for beginners").click();
  await lies(page, "back");
  await page.getByRole("button", { name: "Turn all" }).click();
  await lies(page, "front");
  await expect(show(page)).not.toBeFocused();
});

test("fades instead of turning with reduced motion", { tag: "@engines" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Plain");
  await show(page).focus();
  await page.keyboard.press("Enter");
  await expect(hide(page)).toBeFocused();
  expect(await transforms(page)).toEqual(["none", "none"]);
  await lies(page, "back");
  await expect(front(page)).toHaveCSS("opacity", "0");
  await expect(back(page)).toHaveCSS("opacity", "1");
});

test("prints both sides, the back below the front", async ({ page }) => {
  await open(page, "Front");
  await page.emulateMedia({ media: "print" });
  const [first, second] = [await front(page).boundingBox(), await back(page).boundingBox()];
  await expect(front(page)).toBeVisible();
  await expect(back(page)).toBeVisible();
  expect(second?.y).toBeGreaterThanOrEqual((first?.y ?? 0) + (first?.height ?? 0));
  expect(await back(page).evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0);
});
