import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { wcagContrast } from "culori";
import { fixture } from "./support.js";

const open = fixture("effects");

/** Each animation under the element: how long a cycle takes, whether it runs, and where it is. */
function animations(page: Page, testId: string) {
  return page.getByTestId(testId).evaluate(async (root) => {
    const all = root.getAnimations({ subtree: true });
    // An animation says "paused" a frame before its clock stops.
    await Promise.all(all.map((animation) => animation.ready));
    return all.map((animation) => ({
      seconds: Number(animation.effect?.getComputedTiming().duration) / 1000,
      state: animation.playState,
      at: Number(animation.currentTime),
    }));
  });
}

const states = async (page: Page, testId: string) =>
  (await animations(page, testId)).map((animation) => animation.state);

test("Gradient Text takes duration seconds for one pass", async ({ page }) => {
  await open(page);
  await expect.poll(() => states(page, "gradient")).toEqual(["running"]);
  expect((await animations(page, "gradient")).map((animation) => animation.seconds)).toEqual([8]);
});

for (const effect of ["gradient", "aurora"]) {
  test(`paused holds the frame ${effect} is on, and it goes on from there`, async ({ page }) => {
    await open(page);
    const running = effect === "aurora" ? ["running", "running", "running"] : ["running"];
    const paused = running.map(() => "paused");
    await expect
      .poll(async () => (await animations(page, effect))[0]?.at ?? 0)
      .toBeGreaterThan(300);

    await page.getByRole("button", { name: "Pause" }).click();
    await expect.poll(() => states(page, effect)).toEqual(paused);
    const held = await animations(page, effect);
    expect(held[0]?.at).toBeGreaterThan(300);
    await page.waitForTimeout(500);
    expect(await animations(page, effect)).toEqual(held);

    // Read in the frame it goes on in: a jump, back to the start or ahead, would show.
    const { elapsed, next } = await page.getByTestId(effect).evaluate(async (root) => {
      const button = [...document.querySelectorAll("button")].find(
        (b) => b.textContent === "Pause",
      );
      const start = performance.now();
      button?.click();
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return {
        next: root.getAnimations({ subtree: true }).map((a) => Number(a.currentTime)),
        elapsed: performance.now() - start,
      };
    });
    next.forEach((at, i) => {
      expect(at).toBeGreaterThanOrEqual(held[i]?.at ?? Number.NaN);
      expect(at - (held[i]?.at ?? 0)).toBeLessThan(elapsed + 100);
    });
    await expect.poll(() => states(page, effect)).toEqual(running);
  });
}

test("Aurora holds still at speed 0", async ({ page }) => {
  await open(page);
  await expect.poll(() => states(page, "aurora")).toEqual(["running", "running", "running"]);
  expect(await states(page, "still")).toEqual(["paused", "paused", "paused"]);
});

test("Aurora stops where it is at speed 0, and goes on from there", async ({ page }) => {
  await open(page);
  await expect.poll(() => states(page, "paced")).toEqual(["running", "running", "running"]);
  const places = () =>
    page
      .getByTestId("paced")
      .evaluate((root) =>
        root
          .getAnimations({ subtree: true })
          .map((animation) => Number(animation.effect?.getComputedTiming().progress)),
      );
  // Well into the drift, where another duration means another place.
  await page.getByTestId("paced").evaluate((root) => {
    for (const animation of root.getAnimations({ subtree: true })) animation.currentTime = 6000;
  });
  const expectNear = (now: number[], before: number[]) => {
    expect(now).toHaveLength(3);
    now.forEach((place, i) => {
      expect(Math.abs(place - (before[i] ?? Number.NaN))).toBeLessThan(0.1);
    });
  };
  const running = await places();
  await page.getByRole("button", { name: "Calm" }).click();
  await expect.poll(() => states(page, "paced")).toEqual(["paused", "paused", "paused"]);
  const still = await places();
  expectNear(still, running);
  await page.getByRole("button", { name: "Calm" }).click();
  await expect.poll(() => states(page, "paced")).toEqual(["running", "running", "running"]);
  expectNear(await places(), still);
});

/** The colours of a picture of the page, by position in CSS pixels. */
async function picture(page: Page, clip: { x: number; y: number; width: number; height: number }) {
  const png = (await page.screenshot({ clip, scale: "css" })).toString("base64");
  const { data, width } = await page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d");
    context?.drawImage(image, 0, 0);
    const pixels = context?.getImageData(0, 0, image.width, image.height).data ?? [];
    return { data: [...pixels], width: image.width };
  }, png);
  return {
    width,
    height: data.length / 4 / width,
    at: (x: number, y: number) => data.slice((y * width + x) * 4, (y * width + x) * 4 + 3),
  };
}

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  // Chromium lets the light past a rounded parent's corners unless Aurora has them too.
  test("Aurora keeps to the rounded corners of its parent", async ({ page }) => {
    await open(page, { dark: true, host: "body{background:black}" });
    const box = page.getByTestId("rounded");
    await box.scrollIntoViewIfNeeded();
    const rect = await box.boundingBox();
    if (!rect) throw new Error("No box");
    const { at, width, height } = await picture(page, rect);
    expect(at(width / 2, height - 3)).not.toEqual([0, 0, 0]);
    for (const [x, y] of [
      [2, 2],
      [width - 3, 2],
      [2, height - 3],
      [width - 3, height - 3],
    ] as const) {
      expect(at(x, y), `${x}, ${y}`).toEqual([0, 0, 0]);
    }
  });
});

test("Gradient Text paints the whole of a slanted word and moves nothing beside it", async ({
  page,
}) => {
  await open(page, { host: "body{background:white}" });
  const measure = async (testId: string) => {
    const line = page.getByTestId(testId);
    await line.scrollIntoViewIfNeeded();
    const rect = await line.boundingBox();
    if (!rect) throw new Error("No box");
    const { at, width, height } = await picture(page, { ...rect, x: 0, width: 400 });
    const inked = Array.from({ length: width }, (_, x) => x).filter((x) =>
      Array.from({ length: height }, (_, y) => at(x, y)[0] ?? 255).some((red) => red < 128),
    );
    const after = await line.locator("i").evaluate((el) => el.getBoundingClientRect().x);
    return { from: inked[0], to: inked.at(-1), after };
  };
  const slanted = await measure("slanted");
  const solid = await measure("solid");
  expect(slanted.after).toBe(solid.after);
  expect(Math.abs((slanted.from ?? Number.NaN) - (solid.from ?? 0))).toBeLessThanOrEqual(1);
  expect(Math.abs((slanted.to ?? Number.NaN) - (solid.to ?? 0))).toBeLessThanOrEqual(1);
});

test("Aurora stays inside a parent with the three declarations its page names", async ({
  page,
}) => {
  await open(page);
  const hero = await page.getByTestId("hero").boundingBox();
  expect(hero?.height).toBeGreaterThan(0);
  expect(await page.getByTestId("aurora").boundingBox()).toEqual(hero);
  // Behind the words, and out of the pointer's way.
  const top = await page.getByText("Build something").evaluate((heading) => {
    const box = heading.getBoundingClientRect();
    const hit = document.elementFromPoint(box.right - 5, box.top + box.height / 2);
    return hit === heading;
  });
  expect(top).toBe(true);
});

// Browsers leave backgrounds out of a printed page, and these words are nothing but background.
test("Gradient Text asks for its background in print", async ({ page }) => {
  await open(page);
  const adjust = await page
    .getByTestId("gradient")
    .evaluate((el) => getComputedStyle(el).getPropertyValue("print-color-adjust"));
  expect(adjust).toBe("exact");
  // Chromium answers to both names, so only the file shows that the older one is there.
  const styles = readFileSync(join(import.meta.dirname, "..", "dist", "styles.css"), "utf8");
  expect(styles).toMatch(/-webkit-print-color-adjust:\s*exact/);
});

test("Gradient Text prints dark enough for white paper from dark mode", async ({ page }) => {
  await page.emulateMedia({ media: "print" });
  await open(page, { dark: true });
  const gradient = await page
    .getByTestId("gradient")
    .evaluate((el) => getComputedStyle(el).backgroundImage);
  const colours = gradient.match(/okl[a-z]+\([^)]*\)/g) ?? [];
  expect(colours).toHaveLength(3);
  for (const colour of colours) {
    expect(wcagContrast(colour, "white"), colour).toBeGreaterThanOrEqual(4.5);
  }
});

test("useInView notices an element that mounts late, and that it goes away", async ({ page }) => {
  await open(page);
  const answer = page.getByTestId("late");
  const load = page.getByRole("button", { name: "Load" });
  await expect(answer).toHaveText("false");
  await load.click();
  await expect(answer).toHaveText("true");
  await load.click();
  await expect(answer).toHaveText("false");
});
