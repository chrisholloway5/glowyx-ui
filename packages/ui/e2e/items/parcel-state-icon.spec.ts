import { expect, test } from "@playwright/test";
import { expectEveryChangeToEndWell, go, picture, running } from "../state-icons.js";
import { fixture } from "../support.js";

const open = fixture("../items/parcel-state-icon.fixture");
const states = ["waiting", "packed", "moving", "at-door", "delivered", "returned", "problem"];

test("every change ends as if the parcel had always been there", { tag: "@engines" }, async ({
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
  await go(page, "packed", "moving", "at-door", "delivered");
  const delivered = await picture(page, "delivered");
  expect((await picture(page, "one")).differs(delivered)).toBeLessThan(0.002);
});

test("the box opens at the side it comes from, and makes room for the tick", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const packed = await picture(page, "packed");
  expect([packed.inked(4, 14), packed.inked(20, 14), packed.inked(12, 8)]).toEqual([
    true,
    true,
    true,
  ]);
  const moving = await picture(page, "moving");
  // The box stands 2.5 units further, and its side has gone.
  expect([moving.inked(6.5, 12), moving.inked(22.5, 12), moving.inked(3, 9.75)]).toEqual([
    false,
    true,
    true,
  ]);
  const delivered = await picture(page, "delivered");
  // On the tick, and on the edge of the box beside it.
  expect([delivered.inked(16.25, 20.5), delivered.inked(20, 13.5)]).toEqual([true, false]);
});

test("a parcel moves to the left in right-to-left text, and its tick stays", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const before = await Promise.all(states.map((state) => picture(page, state)));
  await open(page, { dir: "rtl" });
  for (const [index, state] of states.entries()) {
    const now = await picture(page, state);
    const wanted = state === "delivered" ? before[index] : before[index]?.mirrored();
    expect(wanted && now.differs(wanted), state).toBeLessThan(0.002);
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
