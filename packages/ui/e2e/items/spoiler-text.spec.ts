import { expect, type Page, test } from "@playwright/test";
import { itemPage, picture, testEffectPage } from "./page.js";

const { open } = itemPage("spoiler-text");
testEffectPage("spoiler-text", open, { scene: "Open" });

const scenes = ["Dust", "Blur", "Bar"] as const;
const cover = (page: Page) => page.getByRole("button", { name: "Show hidden text" });
const words = (page: Page) => page.locator("[data-spoiler-text-words]");

for (const scene of scenes) {
  test(`${scene}: covered words can't be read aloud, selected or reached`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, scene);
    await expect(cover(page)).toBeVisible();
    await expect(page.locator("#story")).toMatchAriaSnapshot(`
      - paragraph:
        - text: In the last scene
        - button "Show hidden text"
        - text: . See it in a dark room.
    `);
    const selected = await page.evaluate(() => {
      const story = document.getElementById("story") as HTMLElement;
      getSelection()?.selectAllChildren(story);
      return getSelection()?.toString() ?? "";
    });
    expect(selected).toContain("In the last scene");
    expect(selected).not.toContain("keeper");
    expect(selected).not.toContain("tower");
    // From one side to the other there is one stop, and it isn't the link under the cover.
    await page.getByRole("button", { name: "Before" }).focus();
    await page.keyboard.press("Tab");
    await expect(cover(page)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "After" })).toBeFocused();
  });

  test(`${scene}: a press on any of its lines opens it`, { tag: "@engines" }, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const lines = async () => {
      await open(page, scene);
      return cover(page).evaluate((el) =>
        [...el.getClientRects()]
          .filter((box) => box.width > 20)
          .map((box) => [box.x + box.width / 2, box.y + box.height / 2] as const),
      );
    };
    const count = (await lines()).length;
    expect(count).toBeGreaterThanOrEqual(3);
    for (let i = 0; i < count; i++) {
      const [x = 0, y = 0] = (await lines())[i] ?? [];
      await page.mouse.click(x, y);
      await expect(cover(page)).toHaveCount(0);
      await expect(page.getByRole("link", { name: "old tower" })).toBeVisible();
    }
  });
}

for (const key of ["Enter", "Space"]) {
  test(`${key} opens it, and the focus stays on the words`, { tag: "@engines" }, async ({
    page,
  }) => {
    const root = await open(page, "Dust");
    await cover(page).focus();
    await page.keyboard.press(key);
    await expect(root).toHaveAttribute("data-open", "");
    await expect(root).toBeFocused();
    expect(await page.evaluate(() => scrollY)).toBe(0);
    // What comes next is what stands in the words.
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "old tower" })).toBeFocused();
  });
}

test("opening and covering move no line", { tag: "@engines" }, async ({ page }) => {
  for (const scene of scenes) {
    await open(page, scene);
    const places = () =>
      page.locator("#story").evaluate((story) => {
        const last = story.lastChild as Text;
        const range = document.createRange();
        range.selectNodeContents(last);
        const { x, y } = range.getBoundingClientRect();
        return [story.getBoundingClientRect().height, x, y].map((at) => Math.round(at * 10));
      });
    const before = await places();
    await cover(page).click();
    expect(await places(), scene).toEqual(before);
  }
});

test("the grains are gone a moment later", { tag: "@engines" }, async ({ page }) => {
  for (const scene of scenes) {
    const root = await open(page, scene);
    await cover(page).click();
    await expect(root).not.toHaveAttribute("data-opening");
    const look = await root.evaluate((el) => {
      const style = getComputedStyle(el);
      const inner = getComputedStyle(el.querySelector("[data-spoiler-text-words]") as Element);
      return [style.backgroundImage, inner.visibility, inner.filter, inner.opacity];
    });
    expect(look, scene).toEqual(["none", "visible", "none", "1"]);
  }
});

test("with reduced motion the words are there at once", { tag: "@engines" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const scene of scenes) {
    const root = await open(page, scene);
    await cover(page).click();
    await expect(root).toHaveAttribute("data-open", "");
    expect(await root.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    await expect(words(page)).toHaveCSS("opacity", "1");
  }
});

test("a button covers the words again, and the cover gets the focus", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Again");
  await cover(page).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: "old tower" }).focus();
  await page.keyboard.press("Tab");
  const hide = page.getByRole("button", { name: "Hide text" });
  await expect(hide).toBeFocused();
  const box = await hide.boundingBox();
  expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(24);
  await page.keyboard.press("Enter");
  await expect(cover(page)).toBeFocused();
  await expect(words(page)).toHaveAttribute("aria-hidden", "true");
});

test("the cover is at least 24 px high in every line", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Dust");
  const heights = await cover(page).evaluate((el) =>
    [...el.getClientRects()].filter((box) => box.width > 20).map((box) => box.height),
  );
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(23.9);
});

test("nothing of the words shines through", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Red");
  const inside = async (id: string) => {
    const box = await page.locator(`#${id}`).boundingBox();
    if (!box) throw new Error("No box");
    return picture(page, box);
  };
  // The digits lie in blue. A cover that let them through would show some.
  for (const id of ["dust", "bar"]) {
    const { at, width, height } = await inside(id);
    let blue = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const [r = 0, , b = 0] = at(x, y);
        if (b > r + 30) blue++;
      }
    }
    expect(blue, id).toBe(0);
  }
  // Blurred, no pixel has the ink's full strength.
  const { at, width, height } = await inside("blur");
  let sharp = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r = 0, g = 0] = at(x, y);
      if (r > 150 && g < 70) sharp++;
    }
  }
  expect(sharp).toBe(0);
});

test("paper keeps what is covered", async ({ page }) => {
  await page.emulateMedia({ media: "print" });
  await open(page, "Bar");
  await expect(words(page)).toHaveCSS("visibility", "hidden");
});

test("nothing jumps when the script comes", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const scene of scenes) {
    const root = await open(page, scene, { hydrate: 600 });
    const boxes = () =>
      root.evaluate((el) =>
        [...el.getClientRects()].map(({ x, y, width, height }) =>
          [x, y, width, height].map(Math.round),
        ),
      );
    const before = await boxes();
    await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
    await expect(cover(page)).toBeVisible();
    expect(await boxes(), scene).toEqual(before);
  }
});

test.describe("without script", () => {
  test.use({ javaScriptEnabled: false });

  test("the words are plain text", { tag: "@engines" }, async ({ page }) => {
    for (const scene of scenes) {
      await open(page, scene, { hydrate: "never" });
      await expect(words(page)).toHaveCSS("visibility", "visible");
      await expect(words(page)).toHaveCSS("filter", "none");
      await expect(cover(page)).toHaveCount(0);
      await expect(page.locator("#story")).toContainText("puts out the lamp");
    }
  });
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test.skip(({ browserName }) => browserName === "webkit", "WebKit has no forced colours");

  test("each variant is a bar", { tag: "@engines" }, async ({ page }) => {
    for (const scene of scenes) {
      await open(page, scene);
      await expect(words(page), scene).toHaveCSS("visibility", "hidden");
      const ground = await cover(page).evaluate((el) => {
        const probe = document.createElement("i");
        probe.style.cssText = "forced-color-adjust:none;color:ButtonText";
        el.after(probe);
        return [getComputedStyle(el).backgroundColor, getComputedStyle(probe).color];
      });
      expect(ground[0], scene).toBe(ground[1]);
    }
  });
});
