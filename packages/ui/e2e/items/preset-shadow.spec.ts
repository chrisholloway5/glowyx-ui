import { expect, type Page, test } from "@playwright/test";
import { inPart, seen, shapePage, styles } from "./shape-page.js";

const { open, wear } = shapePage("preset-shadow");
const everywhere = { tag: "@engines" };

const depths = ["flat", "line", "quiet", "soft", "deep", "hard"] as const;

const own = ["box-shadow", "border-top-width", "border-top-color", "background-color"];
const lookOf = async (page: Page, part: "outer" | "inner") => {
  const looks: string[] = [];
  for (const id of ["card", "button", "input"])
    looks.push(...(await seen(inPart(page, part, id), ...own)));
  return looks.join(" | ");
};

test(
  "a card, a button and a field follow, also in a part inside another",
  everywhere,
  async ({ page }) => {
    await open(page, "Nested");
    const plain = await lookOf(page, "outer");
    const alone: Record<string, string> = {};
    for (const depth of depths) {
      await wear(page, { outer: `depth-${depth}` });
      alone[depth] = await lookOf(page, "outer");
    }
    expect(alone.quiet).toBe(plain);
    expect(new Set(Object.values(alone)).size).toBe(depths.length);
    for (const outer of depths)
      for (const inner of depths) {
        await wear(page, { outer: `depth-${outer}`, inner: `depth-${inner}` });
        expect(await lookOf(page, "inner"), `${inner} in ${outer}`).toBe(alone[inner]);
      }
  },
);

/**
 * The largest contrast between the page far away from a popup and what is drawn from its edge outwards,
 * or its own surface.
 */
async function edgeOf(page: Page, slot: string) {
  const popup = page.locator(`[data-slot="${slot}"]`);
  await expect(popup).toBeVisible();
  // In its first frame it is see-through, which counts as visible.
  await expect(popup).toHaveCSS("opacity", "1");
  const box = await popup.boundingBox();
  if (!box) throw new Error("Not on the page");
  const shot = await page.screenshot({
    clip: { x: box.x + box.width / 2, y: box.y + box.height - 6, width: 1, height: 40 },
    caret: "hide",
  });
  return page.evaluate(async (shot) => {
    const image = new Image();
    image.src = `data:image/png;base64,${shot}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = image.height;
    const context = canvas.getContext("2d");
    context?.drawImage(image, 0, 0);
    const data = context?.getImageData(0, 0, 1, image.height).data ?? new Uint8ClampedArray();
    const lights: number[] = [];
    for (let at = 0; at < data.length; at += 4) {
      const [r = 0, g = 0, b = 0] = [...data.slice(at, at + 3)].map((value) => {
        const share = value / 255;
        return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
      });
      lights.push(0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
    }
    return Math.max(...lights) / Math.min(...lights);
  }, shot.toString("base64"));
}

for (const dark of [false, true])
  test(`a menu and a dialog can be told from the page in each, by ${dark ? "night" : "day"}`, async ({
    page,
  }) => {
    await open(page, "Popups", { dark });
    // Without what covers the page behind a dialog, which would tell it from the page by itself.
    await page.addStyleTag({ content: "[data-slot$=backdrop] { opacity: 0 !important }" });
    for (const depth of depths) {
      await wear(page, { root: `depth-${depth}` });
      for (const [button, slot] of [
        ["Menu", "menu-content"],
        ["Dialog", "dialog-content"],
      ] as const) {
        await page.getByRole("button", { name: button, exact: true }).click();
        const least = depth === "flat" || depth === "line" || depth === "hard" ? 1.5 : 1.08;
        expect.soft(await edgeOf(page, slot), `${button}, ${depth}`).toBeGreaterThan(least);
        await page.keyboard.press("Escape");
        await expect(page.locator(`[data-slot="${slot}"]`)).toHaveCount(0);
      }
    }
  });

test("a box that scrolls doesn't cut the hard one", everywhere, async ({ page }) => {
  await open(page, "Nested", { root: "depth-hard" });
  const card = inPart(page, "outer", "card");
  const rest = await card.evaluate((el) => {
    const box = document.createElement("div");
    box.style.cssText = "overflow: auto; display: flow-root; width: 300px";
    el.replaceWith(box);
    box.append(el);
    const [own, around] = [el.getBoundingClientRect(), box.getBoundingClientRect()];
    return { right: around.right - own.right, below: around.bottom - own.bottom };
  });
  expect(rest).toEqual({ right: 4, below: 4 });
  await expect(card).toHaveCSS("box-shadow", /4px 4px 0px 0px/);
});

test("a button goes down into its hard shadow, and only there", async ({ page }) => {
  await open(page, "Nested", { outer: "depth-hard", inner: "depth-quiet" });
  for (const [part, way] of [
    ["outer", "2px 2px"],
    ["inner", /^(0px|none)/],
  ] as const) {
    const button = inPart(page, part, "button");
    await button.hover();
    await page.mouse.down();
    await expect(button).toHaveCSS("translate", way);
    const [shadow = ""] = await styles(button, "box-shadow");
    expect(/ 2px 2px 0px 0px/.test(shadow), part).toBe(false);
    await page.mouse.up();
  }
});

test("a dark part of a light page has its hard shadows in the light", async ({ page }) => {
  await open(page, "Nested", { root: "depth-hard", inner: "dark" });
  const colourOf = async (part: "outer" | "inner") =>
    (await styles(inPart(page, part, "card"), "box-shadow"))[0]?.match(
      /\w+\([^)]*\)(?= 4px 4px)/,
    )?.[0];
  const [outer, inner] = [await colourOf("outer"), await colourOf("inner")];
  expect(outer).toBeTruthy();
  expect(inner).toBeTruthy();
  expect(inner).not.toBe(outer);
});

test("a shadow of one's own beside the class wins over it", async ({ page }) => {
  await open(page, "Nested", { root: "depth-soft my-page" });
  await page.addStyleTag({ content: ".my-page { --glowyx-shadow-card: 0 3px 9px red }" });
  const card = inPart(page, "outer", "card");
  expect(await seen(card, "box-shadow")).toEqual(["rgba(255 0 0 255) 0px 3px 9px 0px"]);
});

test("a wireframe stays flat", async ({ page }) => {
  await open(page, "Nested", { root: "wireframe" });
  const flat = await lookOf(page, "outer");
  await wear(page, { root: "wireframe depth-hard", outer: "depth-deep" });
  expect(await lookOf(page, "outer")).toBe(flat);
});
