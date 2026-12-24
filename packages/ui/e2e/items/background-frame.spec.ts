import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/background-frame.fixture", "body{margin:0;background:#fff}");

type Zone = "center" | "start" | "end" | "top" | "bottom";

/** How much of a black sheet is left, in percent, at places given as shares of its box. */
async function left(page: Page, zone: Zone, places: readonly (readonly [number, number])[]) {
  const png = await page.getByTestId(zone).screenshot({ scale: "css" });
  return page.evaluate(
    async ([base64, places]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("No canvas");
      context.drawImage(image, 0, 0);
      return places.map(([u, v]) => {
        const x = Math.min(image.width - 1, Math.round(u * image.width));
        const y = Math.min(image.height - 1, Math.round(v * image.height));
        return Math.round(100 - (context.getImageData(x, y, 1, 1).data[0] ?? 0) / 2.55);
      });
    },
    [png.toString("base64"), places] as const,
  );
}

const zones: Record<Zone, { quiet: [number, number][]; full: [number, number][] }> = {
  center: {
    quiet: [
      [0.5, 0.5],
      [0.3, 0.5],
    ],
    full: [
      [0, 0.5],
      [0.5, 0],
      [1, 1],
    ],
  },
  start: {
    quiet: [
      [0, 0],
      [0.3, 0.5],
      [0.54, 1],
    ],
    full: [
      [0.8, 0],
      [1, 0.5],
    ],
  },
  end: {
    quiet: [
      [1, 0],
      [0.7, 0.5],
      [0.46, 1],
    ],
    full: [
      [0.2, 0],
      [0, 0.5],
    ],
  },
  top: {
    quiet: [
      [0, 0],
      [0.5, 0.3],
    ],
    full: [
      [0.5, 0.5],
      [1, 1],
    ],
  },
  bottom: {
    quiet: [
      [0, 1],
      [0.5, 0.7],
    ],
    full: [
      [0.5, 0.5],
      [1, 0],
    ],
  },
};

test.describe("in a wide section", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  for (const dir of ["ltr", "rtl"] as const) {
    test(`marks are at 30% in the zone and whole outside it, ${dir}`, { tag: "@engines" }, async ({
      page,
    }) => {
      await open(page, { dir, host: ":root{--height:640px}" });
      for (const [zone, { quiet, full }] of Object.entries(zones) as [Zone, typeof zones.start][]) {
        const sides = dir === "rtl" && (zone === "start" || zone === "end");
        const turn = ([u, v]: [number, number]) => [sides ? 1 - u : u, v] as const;
        for (const share of await left(page, zone, quiet.map(turn))) {
          expect(Math.abs(share - 30), `${zone}: ${share}%`).toBeLessThanOrEqual(1);
        }
        for (const share of await left(page, zone, full.map(turn))) {
          expect(share, zone).toBeGreaterThanOrEqual(99);
        }
      }
    });
  }
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 360, height: 700 } });

  test("a zone at a side covers the text, which fills the width there", async ({ page }) => {
    await open(page, { host: ":root{--height:480px}" });
    for (const zone of ["center", "start", "end"] as const) {
      const shares = await left(page, zone, [
        [0, 0.5],
        [0.5, 0.5],
        [1, 0.5],
      ]);
      for (const share of shares) expect(share, `${zone}: ${shares}`).toBeLessThanOrEqual(31);
    }
  });
});
