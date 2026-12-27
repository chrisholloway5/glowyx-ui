import { expect, type Page, test } from "@playwright/test";
import { expectEveryChangeToEndWell, go, picture, running } from "../state-icons.js";
import { fixture } from "../support.js";

const open = fixture("../items/assistant-state-icon.fixture");
const states = ["idle", "listening", "thinking", "speaking", "waiting", "error", "quiet", "loud"];
/** As drawn, without what goes on for ever. */
const still = { host: "[data-slot^=assistant-state-icon-]{animation:none!important}" };

test("every change ends as if the icon had always been in that state", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, still);
  // Nothing plays for the states the page opens with.
  expect(await running(page)).toBe(0);
  await expectEveryChangeToEndWell(page, states);
});

test("states that follow each other quickly end in the last one", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, still);
  await go(page, "listening", "thinking", "speaking", "waiting");
  const own = await picture(page, "waiting");
  expect((await picture(page, "one")).differs(own)).toBeLessThan(0.002);
});

test("the spark draws together into a dot without a hole", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, still);
  const one = page.getByTestId("one");
  for (const time of [130, 150, 170, 190, 210, 230, 249]) {
    await one.evaluate(async (icon, time) => {
      const press = async (state: string) => {
        const buttons = Array.from(document.querySelectorAll("button"));
        buttons.find(({ textContent }) => textContent === state)?.click();
        await new Promise(requestAnimationFrame);
        return icon.getAnimations({ subtree: true });
      };
      for (const animation of await press("idle")) animation.finish();
      for (const animation of await press("thinking")) {
        animation.pause();
        animation.currentTime = time;
      }
    }, time);
    const { inked } = await picture(page, "one");
    const places = [12, 11.5, 12.5, 11, 13].map((x) => inked(x, 12));
    expect(places, `after ${time} ms`).toEqual(places.map(() => true));
  }
});

/** For each state, places on the grid of 24 that are drawn, and places between them that are not. */
const drawings = {
  idle: { drawn: "12,2.5 21.3,12 12,21.5 2.7,12", empty: "12,12 19,5 5,5" },
  listening: { drawn: "6,12 12,8 18,12", empty: "9,12 15,12 12,3" },
  thinking: { drawn: "5,12 12,12 19,12", empty: "8.5,12 15.5,12 12,8" },
  speaking: { drawn: "5.2,12 12,12 18.8,12", empty: "8.5,12 15.5,12 12,8" },
  waiting: { drawn: "19,5 9.75,6.5 17.3,14.25", empty: "9.75,14.25 19,9.5 14,8" },
  error: { drawn: "19.5,4 19.5,10.7 9.75,6.5", empty: "19.5,8.85 9.75,14.25 14,8" },
  quiet: { drawn: "6,12 12,11 18,12", empty: "12,7 6,9 9,12" },
  loud: { drawn: "6,8 12,3.5 18,16", empty: "9,12 15,12 6,4" },
};

test("each state has the drawing it is known by", { tag: "@engines" }, async ({ page }) => {
  await open(page, still);
  for (const [state, { drawn, empty }] of Object.entries(drawings)) {
    const { inked } = await picture(page, state);
    const seen = (places: string) =>
      places.split(" ").filter((place) => {
        const [x = 0, y = 0] = place.split(",").map(Number);
        return inked(x, y);
      });
    expect(seen(drawn).join(" "), state).toBe(drawn);
    expect(seen(empty), state).toEqual([]);
  }
});

/** Holds everything that goes on for ever in the icon of a state at a time after its first delay. */
const at = (page: Page, state: string, time: number) =>
  page.getByTestId(state).evaluate((icon, time) => {
    for (const animation of icon.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = Number(animation.effect?.getTiming().delay) + time;
    }
  }, time);

test("it goes on moving only while it listens, thinks or speaks, from where it is drawn", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const counts = await Promise.all(
    states.map((state) =>
      page
        .getByTestId(state)
        .evaluate((icon) => icon.getAnimations({ subtree: true }).map((one) => one.playState)),
    ),
  );
  expect(counts.map((all) => all.length)).toEqual([0, 3, 3, 2, 0, 0, 0, 0]);
  for (const state of ["listening", "thinking", "speaking"]) {
    await at(page, state, -100);
    const drawn = await picture(page, state);
    await at(page, state, 0);
    expect((await picture(page, state)).differs(drawn), state).toBeLessThan(0.002);
    await at(page, state, 350);
    expect((await picture(page, state)).differs(drawn), state).toBeGreaterThan(0.005);
  }
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`the pulse goes from dot to dot the way people read, ${dir}`, { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page, { dir });
    const order = await page.getByTestId("thinking").evaluate((icon) =>
      icon
        .getAnimations({ subtree: true })
        .map(({ effect }) => ({
          delay: Number(effect?.getTiming().delay),
          slot: ((effect as KeyframeEffect).target as Element).getAttribute("data-slot"),
        }))
        .sort((a, b) => a.delay - b.delay)
        .map(({ slot }) => slot?.replace("assistant-state-icon-", "")),
    );
    const read = ["start", "middle", "end"];
    expect(order).toEqual(dir === "ltr" ? read : read.reverse());
  });
}

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("every change is there at once, and nothing goes on moving", async ({ page }) => {
    await open(page);
    for (const state of [...states].reverse()) {
      await page.getByRole("button", { name: state, exact: true }).click();
      expect(await running(page), state).toBe(0);
      const own = await picture(page, state);
      expect((await picture(page, "one")).differs(own), state).toBeLessThan(0.002);
    }
  });
});
