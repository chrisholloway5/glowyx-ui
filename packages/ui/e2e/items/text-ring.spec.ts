import { expect, type Locator, test } from "@playwright/test";
import { animations, expectGoesOnFromPause, itemPage, testEffectPage } from "./page.js";

const { open } = itemPage("text-ring");
testEffectPage("text-ring", open, { scene: "Seal", continuous: true });
const tag = "@engines";

/** The room between each two letters along the ring, in pixels. The last is the one at the seam. */
const gaps = (root: Locator) =>
  root.evaluate((el) => {
    const text = el.querySelector("text") as SVGTextElement;
    const path = el.querySelector("path") as SVGPathElement;
    const scale = (text.ownerSVGElement?.getBoundingClientRect().width ?? 0) / 128;
    const radius = path.getTotalLength() / (2 * Math.PI);
    const angle = ({ x, y }: DOMPoint) => Math.atan2(x - 64, 64 - y);
    // Without the mark at the end, which has no width.
    const count = text.getNumberOfChars() - 1;
    const way = path.getAttribute("d")?.includes(" 0 1 0 0 ") ? -1 : 1;
    return Array.from({ length: count }, (_, i) => {
      const end = angle(text.getEndPositionOfChar(i));
      const next = angle(text.getStartPositionOfChar((i + 1) % count));
      const between = (way * (next - end) + 5 * Math.PI) % (2 * Math.PI);
      return (between - Math.PI) * radius * scale;
    });
  });

for (const scene of ["Seal", "Inside", "Once", "OnceInside"]) {
  test(`closes without a seam: ${scene}`, { tag }, async ({ page }) => {
    const all = await gaps(await open(page, scene, { hydrate: "never" }));
    const seam = all.at(-1) ?? 0;
    for (const gap of all) expect(Math.abs(gap - seam)).toBeLessThan(1);
    expect(seam).toBeGreaterThan(scene.startsWith("Once") ? 8 : 0.5);
  });
}

test("goes on from where it was held", { tag }, async ({ page }) => {
  await expectGoesOnFromPause(page, await open(page, "Seal"));
});

test("never makes the page wider with its corners", { tag }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const scene of ["Seal", "Card"]) {
    const root = await open(page, scene);
    for (const share of [0, 0.06, 0.125, 0.2]) {
      const wide = await root.evaluate(async (el, share) => {
        for (const one of el.getAnimations({ subtree: true })) {
          one.pause();
          one.currentTime = share * 18_000;
        }
        await new Promise(requestAnimationFrame);
        return document.documentElement.scrollWidth;
      }, share);
      expect(wide).toBe(320);
    }
  }
});

test("leaves its middle and what lies under it to press", { tag }, async ({ page }) => {
  await open(page, "Seal");
  await page.getByRole("button", { name: "Pressed 0" }).click();
  await expect(page.getByRole("button", { name: "Pressed 1" })).toBeVisible();

  await open(page, "Over");
  const at = (x: number, y: number) =>
    page.evaluate(
      ([x = 0, y = 0]) => document.elementFromPoint(x, y)?.getAttribute("href"),
      [x, y],
    );
  const seal = await page.locator("[data-glowyx-text-ring]").first().boundingBox();
  const link = await page.locator("[data-glowyx-text-ring]").last().boundingBox();
  if (!seal || !link) throw new Error("No box");
  expect(await at(seal.x + 64, seal.y + 10), "the letters of a seal").toBe("#under");
  expect(await at(seal.x + 64, seal.y + 64), "its middle").toBe("#under");
  // The whole circle is the link, and its corners aren't.
  expect(await at(link.x + 64, link.y + 6)).toBe("#loaves");
  expect(await at(link.x + 64, link.y + 64)).toBe("#loaves");
  expect(await at(link.x + 4, link.y + 4)).toBe("#under");
});

test("shows the focus round the whole circle", { tag }, async ({ page }) => {
  await open(page, "Over");
  const link = page.getByRole("link", { name: "Our loaves" });
  await link.focus();
  await page.keyboard.press("Shift");
  await expect(link).toBeFocused();
  const { shadow, radius, width, height } = await link.evaluate((el) => {
    const { boxShadow, borderTopLeftRadius } = getComputedStyle(el);
    const { offsetWidth, offsetHeight } = el as HTMLElement;
    return {
      shadow: boxShadow,
      radius: borderTopLeftRadius,
      width: offsetWidth,
      height: offsetHeight,
    };
  });
  expect([width, height]).toEqual([128, 128]);
  expect(Number.parseFloat(radius)).toBeGreaterThanOrEqual(50);
  expect(shadow).toContain("0px 0px 0px 3px");
});

test("runs up under the pointer and glides to rest", { tag }, async ({ page }) => {
  const root = await open(page, "Hover");
  const now = async () => (await animations(root))[0];
  await expect.poll(async () => (await now())?.state).toBe("paused");
  expect((await now())?.at).toBeLessThan(50);
  await root.hover();
  await expect.poll(async () => (await now())?.at ?? 0).toBeGreaterThan(600);
  await page.mouse.move(2, 300);
  await expect.poll(async () => (await now())?.state).toBe("paused");
  const rest = (await now())?.at ?? 0;
  await root.hover();
  await expect.poll(async () => (await now())?.at ?? 0).toBeGreaterThan(rest + 50);
});

test("turns by scrolling, both ways, also where it is fixed", { tag }, async ({ page }) => {
  await open(page, "Scrolled");
  const angle = (name: string) =>
    page
      .locator(`[data-ring=${name}] [data-text-ring-letters]`)
      .evaluate((el) => Number.parseFloat(getComputedStyle(el).rotate) || 0);
  const to = (y: number) => page.evaluate((y) => window.scrollTo(0, y), y);
  await to(180);
  for (const name of ["page", "fixed"]) await expect.poll(() => angle(name)).toBeCloseTo(90, 0);
  await to(90);
  for (const name of ["page", "fixed"]) await expect.poll(() => angle(name)).toBeCloseTo(45, 0);
  await to(0);
  for (const name of ["page", "fixed"]) await expect.poll(() => angle(name)).toBeCloseTo(0, 0);
});

test("has letters of nine pixels in a small ring", { tag }, async ({ page }) => {
  const root = await open(page, "Small");
  const pixels = await root.evaluate((el) => {
    const text = el.querySelector("text") as SVGTextElement;
    const { width } = (text.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
    return (Number.parseFloat(getComputedStyle(text).fontSize) * width) / 128;
  });
  expect(pixels).toBeGreaterThanOrEqual(9);
});
