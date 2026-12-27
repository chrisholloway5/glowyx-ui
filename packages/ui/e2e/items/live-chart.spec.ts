import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/live-chart.fixture");
const slot = (name: string) => `[data-slot=live-chart-${name}]`;

test("the line glides at one pace, and its end stays on it", async ({ page }) => {
  await open(page);
  const frames = await page.evaluate(
    ([layerSlot, pathSlot, headSlot]) =>
      new Promise<{ at: number; x: number; off: number }[]>((done) => {
        const found: { at: number; x: number; off: number }[] = [];
        const layer = document.querySelector(layerSlot as string) as HTMLElement;
        const path = document.querySelector(pathSlot as string) as SVGPathElement;
        const head = document.querySelector(headSlot as string) as HTMLElement;
        const width = layer.getBoundingClientRect().width;
        // Looked at as soon as it is drawn: a slow frame, and what is measured here, would count as a jump otherwise.
        const looks = new MutationObserver(() => {
          const at = performance.now();
          const { left } = layer.getBoundingClientRect();
          const points = [
            ...(path.getAttribute("d") ?? "").matchAll(/ (-?[\d.]+) ([\d.]+)(?=C|$)/g),
          ].map(([, x, y]) => ({ x: Number(x), y: Number(y) }));
          const top = points.reduce((a, b) => (b.y < a.y ? b : a));
          // How far the end is from the drawn curve, in percent of the plot's height.
          const end = 100 - Number.parseFloat(layer.style.translate);
          let [low, high] = [0, path.getTotalLength()];
          while (high - low > 0.01) {
            const middle = (low + high) / 2;
            if (path.getPointAtLength(middle).x < end) low = middle;
            else high = middle;
          }
          found.push({
            at,
            x: left + (top.x / 100) * width,
            off: Math.abs(path.getPointAtLength(low).y - Number.parseFloat(head.style.top)),
          });
          if (at - (found[0]?.at ?? at) < 2500) return;
          looks.disconnect();
          done(found);
        });
        looks.observe(layer, { attributeFilter: ["style"] });
      }),
    [slot("layer"), slot("path"), slot("head")],
  );
  const width = (await page.locator(slot("layer")).boundingBox())?.width ?? 0;
  const first = frames[0] as (typeof frames)[number];
  // In every picture the peak is where a steady pace would have it, whether a row has just come or not.
  for (const { at, x, off } of frames) {
    expect(Math.abs(first.x - x - ((at - first.at) / 15_000) * width)).toBeLessThan(width / 100);
    expect(off).toBeLessThan(0.5);
  }
});

test("a pointer that rests holds on to its row until that leaves", async ({ page }) => {
  await open(page);
  const plot = await page.locator(slot("view")).boundingBox();
  const { x = 0, y = 0, width = 0 } = plot ?? {};
  const title = page.locator("[data-slot=chart-tooltip-title]");
  const guide = page.locator(slot("guide"));

  await page.mouse.move(x + width * 0.7, y + 40);
  const row = await title.textContent();
  const before = (await guide.boundingBox())?.x ?? 0;
  await page.waitForTimeout(2200);
  await expect(title).toHaveText(row ?? "");
  expect(before - ((await guide.boundingBox())?.x ?? 0)).toBeGreaterThan(width * 0.1);

  // The row from before isn't there again when this one goes, which takes some three seconds.
  await page.mouse.move(x + width * 0.2, y + 40);
  await expect(title).not.toHaveText(row ?? "");
  await expect(title).toHaveCount(0, { timeout: 8000 });
});
