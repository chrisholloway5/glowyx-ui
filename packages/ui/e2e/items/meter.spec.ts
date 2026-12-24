import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/meter.fixture");

test("shows two pixels of the smallest level, and none of an empty one", async ({ page }) => {
  await open(page);
  const fill = (name: string) =>
    page.getByRole("meter", { name }).locator("[data-slot=meter-indicator]");
  expect((await fill("Trace").boundingBox())?.width).toBeCloseTo(2, 1);
  await expect(fill("Nothing")).toHaveCount(0);
});

test("reads a group with its name and the words where there is no value", async ({ page }) => {
  await open(page);
  // Without the letter that Base UI hides in a meter.
  await expect(page.getByRole("group", { name: "Unknown" })).toMatchAriaSnapshot(`
    - group "Unknown":
      - /children: equal
      - text: Unknown No data
  `);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`fills from the start, and keeps its marks on the bar, ${dir}`, async ({ page }) => {
    await open(page, { dir });
    const half = page.getByRole("meter", { name: "Half" });
    const track = await half.locator("[data-slot=meter-track]").boundingBox();
    const fill = await half.locator("[data-slot=meter-indicator]").boundingBox();
    if (!track || !fill) throw new Error("The meter isn't there.");
    expect(fill.width).toBeCloseTo(150, 0);
    expect(fill.x - track.x).toBeCloseTo(dir === "ltr" ? 0 : 150, 0);
    const marks = await half
      .locator("[data-slot=meter-mark]")
      .evaluateAll((all) => all.map((mark) => mark.getBoundingClientRect().x));
    const at = marks.map((x) => Math.round(x - track.x));
    expect(dir === "ltr" ? at : at.reverse()).toEqual([0, 149, 298]);
  });
}
