import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

// As an app without Tailwind crops by the width of a box: with the variable alone.
const open = fixture(
  "../items/sample-scenes.fixture",
  "@container (min-width: 600px) { [data-testid=cropped] { --glowyx-sample-scenes-crop: 0; } }",
);

/** What stands outside its picture by more than a pixel, and what text is cut off. */
const strays = (page: Page, testId: string) =>
  page.getByTestId(testId).evaluateAll((scenes) =>
    scenes.flatMap((scene) => {
      const frame = scene.getBoundingClientRect();
      return [...scene.querySelectorAll<HTMLElement>("[data-slot]")].flatMap((el) => {
        // The streets of the map lead out of it.
        if (el instanceof SVGElement && !(el instanceof SVGSVGElement)) return [];
        const { left, right, top, bottom } = el.getBoundingClientRect();
        const out =
          left < frame.left - 1 ||
          right > frame.right + 1 ||
          top < frame.top - 1 ||
          bottom > frame.bottom + 1;
        const box = el.parentElement?.closest("[data-slot]") ?? el;
        const low = bottom > box.getBoundingClientRect().bottom + 2;
        const inFlow =
          !el.closest(".absolute.size-0") && getComputedStyle(el).position === "static";
        const cut = el.scrollWidth > el.clientWidth + 1 && el.className.includes("truncate");
        const why = [out && "out", low && inFlow && "below its box", cut && "cut"].filter(Boolean);
        return why.length > 0
          ? [`${scene.getAttribute("data-shown")}: ${el.textContent?.slice(0, 30)} ${why}`]
          : [];
      });
    }),
  );

for (const dir of ["ltr", "rtl"] as const) {
  test(`${dir}: nothing leaves its picture or is cut off, at 160 px and at 960 px`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, { dir });
    expect(await page.getByTestId("screen").count()).toBe(88);
    expect(await strays(page, "screen")).toEqual([]);
    expect(await strays(page, "phone")).toEqual([]);
  });
}

test("a picture has its ratio, and one em grows with it", async ({ page }) => {
  await open(page);
  const facts = await page.getByTestId("screen").evaluateAll((scenes) =>
    scenes.map((scene) => {
      const { width, height } = scene.getBoundingClientRect();
      const drawing = scene.firstElementChild as Element;
      return {
        ratio: width / height,
        wide: scene.getAttribute("data-ratio") === "wide",
        ems: width / Number.parseFloat(getComputedStyle(drawing).fontSize),
        full: scene.getAttribute("data-density") === "full",
      };
    }),
  );
  for (const { ratio, wide, ems, full } of facts) {
    expect(ratio).toBeCloseTo(wide ? 16 / 9 : 4 / 3, 1);
    expect(ems).toBeCloseTo(full ? 60 : 30, 0);
  }
});

test("words are bars in a small picture and words in a large one", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const looks = await page.getByTestId("screen").evaluateAll((scenes) =>
    scenes.map((scene) => {
      const { opacity, backgroundSize } = getComputedStyle(
        scene.querySelector(".truncate") as Element,
      );
      return `${scene.getBoundingClientRect().width} ${scene.getAttribute("data-density")}: ${opacity} ${backgroundSize}`;
    }),
  );
  // A compact picture has words down to 160px.
  expect([...new Set(looks)].sort()).toEqual([
    "160 compact: 1 100% 0%",
    "160 full: 0.4 100% 50%",
    "960 compact: 1 100% 0%",
    "960 full: 1 100% 0%",
  ]);
});

test("words stay words for somebody with large text, since the letters don't grow with it", async ({
  page,
}) => {
  await open(page, {
    host: "html { font-size: 200%; } [data-testid=box] { width: 400px !important; }",
  });
  const words = page.getByTestId("cropped").locator(".truncate").first();
  await expect(words).toHaveCSS("background-size", "100% 0%");
});

test("a quarter shows the lit part whole, but where parts are wider than it", async ({ page }) => {
  await open(page);
  const whole = await page.getByTestId("quarter").evaluateAll((scenes) =>
    scenes
      .filter((scene) => {
        const frame = scene.getBoundingClientRect();
        const lit = scene.querySelector("[data-lit]") as Element;
        // On the map, the name below the place belongs to it.
        const name =
          scene.getAttribute("data-scene") === "map"
            ? [...scene.querySelectorAll(".rounded-lg")].slice(-1)
            : [];
        return [lit, ...name].every((el) => {
          const { left, right, top, bottom } = el.getBoundingClientRect();
          return (
            left >= frame.left && right <= frame.right && top >= frame.top && bottom <= frame.bottom
          );
        });
      })
      .map((scene) => scene.getAttribute("data-shown")),
  );
  const both = (name: string) => [`${name} standard`, `${name} wide`];
  // In a wide profile a piece of work is higher than the quarter. In a narrow font more parts fit.
  expect(whole).toEqual(
    expect.arrayContaining(
      [
        ...["inbox", "board", "chart", "calendar", "map", "flow"].map((name) => `${name} start`),
        ...["chart", "calendar", "chat", "map", "flow"].map((name) => `${name} end`),
      ]
        .flatMap(both)
        .concat("profile end standard"),
    ),
  );
});

test("the start of a profile has the whole face", async ({ page }) => {
  await open(page);
  for (const ratio of ["standard", "wide"]) {
    const above = await page.locator(`[data-shown="profile start ${ratio}"]`).evaluate((scene) => {
      const face = scene.querySelector(".-mt-\\[3em\\]") as Element;
      return scene.getBoundingClientRect().top - face.getBoundingClientRect().top;
    });
    expect(above).toBeLessThanOrEqual(0);
  }
});

test("a phone keeps the top 6% free for its camera", async ({ page }) => {
  await open(page);
  const tops = await page.getByTestId("phone").evaluateAll((scenes) =>
    scenes.map((scene) => {
      const frame = scene.getBoundingClientRect();
      const things = [...scene.querySelectorAll("[data-slot]")].filter(
        (el) => el.childElementCount === 0,
      );
      const top = Math.min(...things.map((el) => el.getBoundingClientRect().top));
      return (top - frame.top) / frame.height;
    }),
  );
  expect(tops).toHaveLength(8);
  for (const top of tops) expect(top).toBeGreaterThanOrEqual(0.06);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`${dir}: a crop turns on and off with the width of its box, in CSS alone`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, { dir });
    const scene = page.getByTestId("cropped");
    const shown = () =>
      scene.evaluate((el) => {
        const frame = el.getBoundingClientRect();
        const drawing = (el.firstElementChild as Element).getBoundingClientRect();
        const lit = (el.querySelector("[data-lit]") as Element).getBoundingClientRect();
        return {
          scale: drawing.width / frame.width,
          // How far the picture's start lies outside the frame, as a share of the frame's width.
          before:
            (getComputedStyle(el).direction === "rtl"
              ? drawing.right - frame.right
              : frame.left - drawing.left) / frame.width,
          whole: lit.left >= frame.left && lit.right <= frame.right,
        };
      });
    expect((await shown()).scale).toBeCloseTo(1);

    await page.getByTestId("box").evaluate((el) => {
      el.style.width = "300px";
    });
    const cropped = await shown();
    expect(cropped.scale).toBeCloseTo(2);
    expect(cropped.before).toBeCloseTo(0.36);
    // The quarter it shows has the lit card in it, whole.
    expect(cropped.whole).toBe(true);
  });
}
