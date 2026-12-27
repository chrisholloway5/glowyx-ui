import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("split-input");

const mix = (page: Page) => page.getByRole("group", { name: "Mix" });
const values = (page: Page) =>
  mix(page)
    .getByRole("textbox")
    .evaluateAll((fields) => fields.map((field) => (field as HTMLInputElement).value));

for (const dir of ["ltr", "rtl"] as const) {
  test(`one drag to the end and back leaves the others as they were, ${dir}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, dir === "rtl" ? "SharesRtl" : "Shares", { dir });
    const track = await mix(page).locator("[data-slot=slider-track]").first().boundingBox();
    const thumb = await mix(page).locator("[data-slot=slider-thumb]").first().boundingBox();
    if (!track || !thumb) throw new Error("not drawn");
    const start = thumb.x + thumb.width / 2;
    const y = thumb.y + thumb.height / 2;
    const end = dir === "ltr" ? track.x + track.width + 20 : track.x - 20;
    await page.mouse.move(start, y);
    await page.mouse.down();
    await page.mouse.move((start + end) / 2, y, { steps: 5 });
    await page.mouse.move(end, y, { steps: 5 });
    await expect.poll(() => values(page)).toEqual(["100%", "0%", "0%"]);
    await page.mouse.move(start, y, { steps: 8 });
    await expect.poll(() => values(page)).toEqual(["20%", "60%", "20%"]);
    await page.mouse.up();
  });
}

test("the slider goes below its label where it is narrow, and nothing overlaps", async ({
  page,
}) => {
  await open(page, "Shares");
  const line = mix(page).locator("[data-slot=split-input-line]").last();
  const boxes = async () => {
    const [name, slider, end] = await Promise.all(
      ["split-input-name", "slider", "split-input-end"].map((slot) =>
        line.locator(`[data-slot=${slot}]`).boundingBox(),
      ),
    );
    if (!name || !slider || !end) throw new Error("not drawn");
    return { name, slider, end };
  };
  const wide = await boxes();
  expect(wide.slider.x).toBeGreaterThanOrEqual(wide.name.x + wide.name.width);
  expect(wide.end.x).toBeGreaterThanOrEqual(wide.slider.x + wide.slider.width);

  await page.setViewportSize({ width: 320, height: 800 });
  const narrow = await boxes();
  expect(narrow.slider.y).toBeGreaterThanOrEqual(narrow.name.y + narrow.name.height);
  expect(narrow.slider.y).toBeGreaterThanOrEqual(narrow.end.y + narrow.end.height);
  expect(narrow.end.x).toBeGreaterThanOrEqual(narrow.name.x + narrow.name.width);
});

test("a sum that is wrong brings the focus to the first slider when it is sent", async ({
  page,
}) => {
  await open(page, "Shares");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("This has to add up to 100%. It is 20% now.").first()).toBeVisible();
  const slider = page.getByRole("group", { name: "Hours" }).getByRole("slider").first();
  await expect(slider).toBeFocused();
  await expect(slider).toHaveAttribute("aria-valuetext", "20 percent");
  await page.keyboard.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", "21 percent");
});
