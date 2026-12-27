import { expect, test } from "@playwright/test";
import { expectEveryChangeToEndWell, go, picture, running } from "../state-icons.js";
import { fixture } from "../support.js";

const open = fixture("../items/document-state-icon.fixture");
const states = ["draft", "review", "signed", "published", "archived"];

test("every change ends as if the document had always been there", { tag: "@engines" }, async ({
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
  await go(page, "review", "signed", "published", "archived");
  const archived = await picture(page, "archived");
  expect((await picture(page, "one")).differs(archived)).toBeLessThan(0.002);
});

test("only a draft has gaps in its edge, and none of them at a corner", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  // Three corners of the page and the slope of the fourth, and two places on its long side.
  const places = [
    [6.13, 3.13],
    [16.5, 4.5],
    [17.87, 20.87],
    [6.13, 20.87],
    [5.25, 15.2],
    [5.25, 12.2],
  ] as const;
  const edge = async (state: string) => {
    const { inked } = await picture(page, state);
    return places.map(([x, y]) => inked(x, y));
  };
  expect(await edge("draft")).toEqual([true, true, true, true, true, false]);
  expect(await edge("signed")).toEqual([true, true, true, true, true, true]);
});

test("the page makes room for the eye, and its foot is out of sight in the tray", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const review = await picture(page, "review");
  expect([review.inked(15.75, 16.75), review.inked(12.5, 16.75)]).toEqual([true, false]);
  // The long side of the page ends above the eye.
  const signed = await picture(page, "signed");
  expect([signed.inked(18.75, 12), review.inked(18.75, 12)]).toEqual([true, false]);
  const archived = await picture(page, "archived");
  // Its top has come down, and neither in the tray nor below it is there a line of the page.
  expect([
    archived.inked(10, 3.75),
    archived.inked(12, 21.25),
    archived.inked(5.25, 18),
    archived.inked(12, 23.25),
  ]).toEqual([true, true, false, false]);
});

test("the page is the same from right to left", async ({ page }) => {
  await open(page);
  const before = await Promise.all(states.map((state) => picture(page, state)));
  await open(page, { dir: "rtl" });
  for (const [index, state] of states.entries()) {
    const wanted = before[index];
    expect(wanted && (await picture(page, state)).differs(wanted), state).toBeLessThan(0.002);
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
