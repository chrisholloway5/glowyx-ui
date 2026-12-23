import { expect, type Page, test } from "@playwright/test";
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
    .evaluate((el) => getComputedStyle(el).getPropertyValue("-webkit-print-color-adjust"));
  expect(adjust).toBe("exact");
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
