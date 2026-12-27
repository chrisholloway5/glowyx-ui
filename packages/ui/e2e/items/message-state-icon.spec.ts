import { expect, test } from "@playwright/test";
import { expectEveryChangeToEndWell, go, picture, running } from "../state-icons.js";
import { fixture } from "../support.js";

const open = fixture("../items/message-state-icon.fixture");
const states = ["sending", "sent", "delivered", "read", "failed"];

test("every change ends as if the message had always been there", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  // Nothing plays for the states the page opens with.
  expect(await running(page)).toBe(0);
  await expectEveryChangeToEndWell(page, states);
});

test("states that follow each other quickly end in the last one", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await go(page, "sent", "delivered", "read");
  const read = await picture(page, "read");
  expect((await picture(page, "one")).differs(read)).toBeLessThan(0.002);
});

test("the ticks of a message that was read are holes in a pill", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const delivered = await picture(page, "delivered");
  const read = await picture(page, "read");
  // On the long side of the first tick, and between the two.
  expect([delivered.inked(10.25, 12), delivered.inked(14, 12)]).toEqual([true, false]);
  expect([read.inked(10.75, 12), read.inked(13.5, 12), read.inked(2, 12)]).toEqual([
    false,
    true,
    true,
  ]);
});

test("going back is there at once", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  for (const [from, to] of [
    ["read", "delivered"],
    ["read", "sent"],
    ["delivered", "sent"],
    ["failed", "sending"],
    ["read", "sending"],
  ] as const) {
    await go(page, from);
    // Whatever starts is held at its beginning.
    await page.evaluate(async (to) => {
      const buttons = Array.from(document.querySelectorAll("button"));
      buttons.find(({ textContent }) => textContent === to)?.click();
      await new Promise(requestAnimationFrame);
      for (const animation of document.getAnimations()) {
        animation.pause();
        animation.currentTime = 0;
      }
    }, to);
    const own = await picture(page, to);
    expect((await picture(page, "one")).differs(own), `${from} to ${to}`).toBeLessThan(0.002);
  }
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("every change is there at once", async ({ page }) => {
    await open(page);
    for (const state of states) {
      await page.getByRole("button", { name: state, exact: true }).click();
      expect(await running(page), state).toBe(0);
      const own = await picture(page, state);
      expect((await picture(page, "one")).differs(own), state).toBeLessThan(0.002);
    }
  });
});
