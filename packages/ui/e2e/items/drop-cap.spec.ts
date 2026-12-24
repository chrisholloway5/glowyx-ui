import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/drop-cap.fixture");
const everywhere = { tag: "@engines" };

/** Where the text after the letter stands: the start of each line, from the paragraph's own start. */
const lineStarts = (place: Locator) =>
  place.evaluate((place) => {
    const paragraph = place.querySelector("[data-slot=drop-cap]") as HTMLElement;
    const text = paragraph.firstChild as Text;
    const { left } = paragraph.getBoundingClientRect();
    const range = document.createRange();
    const lines = new Map<number, number>();
    for (let i = 1; i < text.length; i++) {
      range.setStart(text, i);
      range.setEnd(text, i + 1);
      const { left: at, top, width } = range.getBoundingClientRect();
      if (width > 0 && !lines.has(Math.round(top))) lines.set(Math.round(top), at - left);
    }
    return [...lines.values()];
  });

/** The rows of pixels in which the letter is drawn, and where the lines beside it have their base. */
async function drawn(place: Locator) {
  const shot = await place.screenshot();
  return place.evaluate(async (place, source) => {
    const image = new Image();
    image.src = `data:image/png;base64,${source}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d") as CanvasRenderingContext2D;
    context.drawImage(image, 0, 0);
    // The stem of the H: the first 25 px hold nothing else in the first three lines.
    const { data } = context.getImageData(0, 0, 25, image.height);
    const rows: number[] = [];
    for (let y = 0; y < image.height; y++) {
      for (let x = 0; x < 25; x++) {
        if ((data[(y * 25 + x) * 4] as number) < 120) {
          rows.push(y);
          break;
        }
      }
    }
    const top = rows[0] as number;
    const last = rows.findIndex((y, i) => rows[i + 1] !== y + 1);
    const style = getComputedStyle(place);
    context.font = `${style.fontSize} ${style.fontFamily}`;
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = context.measureText("H");
    const line = Number.parseFloat(style.lineHeight);
    const paragraph = place.querySelector("p") as HTMLElement;
    const begins = paragraph.getBoundingClientRect().top - place.getBoundingClientRect().top;
    const base = begins + (line - up - down) / 2 + up;
    return {
      top,
      bottom: (rows[last] as number) + 1,
      firstCapitals: base - context.measureText("H").actualBoundingBoxAscent,
      thirdBase: base + 2 * line,
    };
  }, shot.toString("base64"));
}

/** In px. Safari rounds where the lines have their base. */
const slack = 3;

for (const font of ["Georgia", "Arial"]) {
  test(
    `reaches from the capitals of the first line to the base of the third, in ${font}`,
    everywhere,
    async ({ page }) => {
      await open(page);
      const { top, bottom, firstCapitals, thirdBase } = await drawn(page.getByTestId(font));
      expect(Math.abs(top - firstCapitals)).toBeLessThanOrEqual(slack);
      expect(Math.abs(bottom - thirdBase)).toBeLessThanOrEqual(slack);
    },
  );
}

test("pushes three lines aside and no fourth", everywhere, async ({ page }) => {
  await open(page);
  for (const id of ["Georgia", "Arial", "box"]) {
    const starts = await lineStarts(page.getByTestId(id));
    for (const start of starts.slice(0, 3)) expect(start, id).toBeGreaterThan(40);
    expect(starts[3], id).toBeCloseTo(0, 0);
  }
});

test(
  "keeps a box to its lines in a font that stands low, at any size",
  everywhere,
  async ({ page }) => {
    await open(page);
    for (const lines of [2, 3, 4, 5]) {
      for (const size of [14, 32]) {
        const starts = await lineStarts(page.getByTestId(`low-${lines}-${size}`));
        const aside = starts.filter((start) => start > 20).length;
        expect(aside, `${lines} lines at ${size}px`).toBe(lines);
      }
    }
  },
);

test(
  "hangs outside of the text where there is room, and is sunk where there is none",
  everywhere,
  async ({ page }) => {
    await open(page);
    const place = page.getByTestId("margin");
    for (const start of await lineStarts(place)) expect(Math.abs(start)).toBeLessThan(6);
    await page.setViewportSize({ width: 700, height: 800 });
    const [first = 0, , , fourth] = await lineStarts(place);
    expect(first).toBeGreaterThan(40);
    expect(fourth).toBeCloseTo(0, 0);
  },
);

test(
  "lets the next paragraph begin below the letter, at the edge",
  everywhere,
  async ({ page }) => {
    await open(page);
    const [cap, next] = await page
      .getByTestId("short")
      .locator("p")
      .evaluateAll((all) => all.map((p) => p.getBoundingClientRect().toJSON()));
    // Five lines of 28.8 px, though the text fills two or three.
    expect(cap.height).toBeGreaterThan(4.3 * 28.8);
    expect(next.top).toBeGreaterThanOrEqual(cap.bottom);
    expect(next.left).toBe(cap.left);
  },
);

test(
  "draws no letter in Arabic, which the page says by lang alone",
  everywhere,
  async ({ page }) => {
    await open(page);
    const starts = await lineStarts(page.getByTestId("arabic"));
    for (const start of starts.slice(1)) expect(start).toBeCloseTo(0, 0);
    // The second letter follows the first at once.
    expect(starts[0]).toBeLessThan(20);
  },
);
