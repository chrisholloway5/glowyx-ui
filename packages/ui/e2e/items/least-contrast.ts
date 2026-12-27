import type { Locator, Page } from "@playwright/test";

/**
 * The faintest contrast of a text with what is painted behind it. For a text on a gradient, a glow or a
 * picture, which axe leaves out because it only knows plain colours. The text has one colour, and stands still.
 */
export async function leastContrast(page: Page, text: Locator): Promise<number> {
  await text.scrollIntoViewIfNeeded();
  const clip = await text.boundingBox();
  if (!clip) throw new Error("The text isn't on the page");
  // What is in it goes as well: an arrow after a link has the same colour, and is no ground of the words.
  const hide = await page.addStyleTag({
    content: "[data-unseen], [data-unseen] * { color: transparent !important }",
  });
  const color = await text.evaluate((element) => {
    const { color } = getComputedStyle(element);
    element.setAttribute("data-unseen", "");
    return color;
  });
  // Without its transition: a link would still be fading.
  const png = await page.screenshot({ clip, scale: "css", animations: "disabled" });
  await text.evaluate((element) => element.removeAttribute("data-unseen"));
  await hide.evaluate((style) => (style as HTMLElement).remove());
  return page.evaluate(
    async ([base64, ink]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("No canvas");
      const linear = Array.from({ length: 256 }, (_, value) =>
        value <= 10 ? value / 3294.6 : ((value / 255 + 0.055) / 1.055) ** 2.4,
      );
      const luminance = (pixels: Uint8ClampedArray, at: number) =>
        0.2126 * (linear[pixels[at] ?? 0] ?? 0) +
        0.7152 * (linear[pixels[at + 1] ?? 0] ?? 0) +
        0.0722 * (linear[pixels[at + 2] ?? 0] ?? 0);
      context.fillStyle = ink;
      context.fillRect(0, 0, 1, 1);
      const own = context.getImageData(0, 0, 1, 1).data;
      if (own[3] !== 255) throw new Error(`The text is see-through: ${ink}`);
      const words = luminance(own, 0);
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, image.width, image.height);
      let least = 21;
      for (let at = 0; at < data.length; at += 4) {
        const paper = luminance(data, at);
        least = Math.min(least, (Math.max(words, paper) + 0.05) / (Math.min(words, paper) + 0.05));
      }
      return least;
    },
    [png.toString("base64"), color] as const,
  );
}
