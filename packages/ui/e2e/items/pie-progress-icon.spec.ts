import { expect, type Page, test } from "@playwright/test";
import { expectEveryChangeToEndWell, go, picture, running } from "../state-icons.js";
import { fixture } from "../support.js";

const open = fixture("../items/pie-progress-icon.fixture");
const values = ["0", "1%", "25%", "75%", "99%", "done"];

test("every change ends as if the disc had always been filled so far", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  // Nothing plays for the values the page opens with.
  expect(await running(page)).toBe(0);
  await expectEveryChangeToEndWell(page, values);
});

test("values that follow each other quickly end in the last one", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await go(page, "25%", "75%", "99%", "done", "75%");
  const own = await picture(page, "75%");
  expect((await picture(page, "one")).differs(own)).toBeLessThan(0.002);
});

/** How much ink there is, in square units of the grid. */
async function area(page: Page, id: string) {
  const { ink } = await picture(page, id);
  return (ink.reduce((sum, value) => sum + value, 0) / 255 / ink.length) * 24 * 24;
}

for (const size of ["", " small"]) {
  test(`the disc is filled as far as it says${size && " at 16 px too"}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page);
    const ring = await area(page, `0${size}`);
    // A radius of 6.5 units.
    const share = async (value: string) =>
      ((await area(page, `${value}${size}`)) - ring) / (Math.PI * 6.5 ** 2);
    const shares = [];
    for (const value of ["1%", "25%", "75%", "99%"]) shares.push(await share(value));
    for (const [index, wanted] of [0.06, 0.25, 0.75, 0.92].entries()) {
      expect(Math.abs(Number(shares[index]) - wanted), `${wanted}`).toBeLessThan(0.04);
    }
  });
}

test("the parts that aren't done yet show faintly, with a gap between them", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  // The middle of each quarter, from the top on, and the gap between the first two.
  const places = [
    [15, 9],
    [15, 15],
    [9, 15],
    [9, 9],
    [16, 12],
  ] as const;
  const inked = async (state: string) => {
    await go(page, state);
    const { ink } = await picture(page, "parts");
    const width = Math.sqrt(ink.length);
    return places.map(([x, y]) => {
      const seen = Number(ink[(y / 24) * width * width + (x / 24) * width]);
      return seen > 200 ? "full" : seen > 30 ? "faint" : "none";
    });
  };
  expect(await inked("0")).toEqual(["faint", "faint", "faint", "faint", "none"]);
  expect(await inked("1%")).toEqual(["full", "faint", "faint", "faint", "none"]);
  expect(await inked("75%")).toEqual(["full", "full", "full", "faint", "none"]);
  expect(await inked("99%")).toEqual(["full", "full", "full", "faint", "none"]);
  await go(page, "done");
  const done = await picture(page, "done");
  expect((await picture(page, "parts")).differs(done)).toBeLessThan(0.002);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("every change is there at once", async ({ page }) => {
    await open(page);
    for (const value of [...values].reverse()) {
      await page.getByRole("button", { name: value, exact: true }).click();
      expect(await running(page), value).toBe(0);
      const own = await picture(page, value);
      expect((await picture(page, "one")).differs(own), value).toBeLessThan(0.002);
    }
  });
});
