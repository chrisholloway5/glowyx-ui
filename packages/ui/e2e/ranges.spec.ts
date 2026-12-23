import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

const open = fixture("ranges");

const part = (page: Page, testId: string, slot: string) =>
  page.getByTestId(testId).locator(`[data-slot=${slot}]`);

const css = (locator: Locator, property: string) =>
  locator.evaluate((el, name) => getComputedStyle(el).getPropertyValue(name), property);

/** What a colour computes to on this page: a token or a system colour. */
const resolved = (page: Page, colour: string) =>
  page.evaluate((value) => {
    const probe = document.createElement("div");
    probe.style.backgroundColor = value;
    document.body.append(probe);
    const { backgroundColor } = getComputedStyle(probe);
    probe.remove();
    return backgroundColor;
  }, colour);

const middle = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("The element isn't drawn");
  return box.x + box.width / 2;
};

test("each kind of slider is named where a screen reader reads it", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("low")).toMatchAriaSnapshot(`
    - group:
      - slider "Low": "20"
  `);
  await expect(page.getByTestId("labelled-by")).toMatchAriaSnapshot(`
    - group:
      - slider "Contrast": "60"
  `);
  await expect(page.getByTestId("labelled")).toMatchAriaSnapshot(`
    - group "Zoom":
      - text: Zoom
      - status: "40"
      - slider "Zoom": "40"
  `);
  await expect(page.getByTestId("range")).toMatchAriaSnapshot(`
    - group "Price":
      - slider "Minimum price": "20"
      - slider "Maximum price": "80"
  `);
  // A snapshot matches when it leaves something out, so say that the name isn't read twice.
  await expect(page.getByTestId("low")).not.toHaveAttribute("aria-label");
});

test("a slider goes back with its form, after a reset button and after a form action", async ({
  page,
}) => {
  await open(page);
  const thumb = page.getByTestId("reset").locator("[data-slot=slider-thumb]").nth(1);
  const before = await middle(thumb);
  await page.getByRole("slider", { name: "To" }).press("End");
  expect(await middle(thumb)).toBeGreaterThan(before + 20);
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.getByRole("slider", { name: "To" })).toHaveValue("80");
  expect(await middle(thumb)).toBeCloseTo(before, 0);

  const tip = page.getByRole("slider", { name: "Tip" });
  await tip.press("End");
  await expect(tip).toHaveValue("100");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(tip).toHaveValue("10");
});

test("an invalid slider has a red thumb, and focus still shows on it", async ({ page }) => {
  await open(page);
  const thumb = part(page, "invalid", "slider-thumb");
  const red = await resolved(page, "var(--destructive)");
  expect(await css(part(page, "low", "slider-thumb"), "border-top-color")).not.toBe(red);
  expect(await css(thumb, "border-top-color")).toBe(red);
  const atRest = await css(thumb, "box-shadow");
  expect(atRest).toContain("0px 0px 0px 3px");
  expect(atRest).not.toBe(await css(part(page, "low", "slider-thumb"), "box-shadow"));

  await page.getByRole("slider", { name: "Volume" }).press("ArrowRight");
  // The ring at full strength, clear of the thumb by the 2px offset every focused thumb has.
  await expect.poll(() => css(thumb, "box-shadow")).toContain(`${red} 0px 0px 0px 5px`);
  expect(await css(thumb, "border-top-color")).toBe(red);
});

test("tracks, fills and thumbs are square at radius 0 and round by default", async ({ page }) => {
  const parts = [
    ["low", "slider-track"],
    ["low", "slider-range"],
    ["low", "slider-thumb"],
    ["progress-low", "progress-track"],
    ["progress-low", "progress-indicator"],
  ] as const;
  await open(page);
  for (const [testId, slot] of parts) {
    const el = part(page, testId, slot);
    const { height } = (await el.boundingBox()) ?? { height: 0 };
    const radius = Number.parseFloat(await css(el, "border-top-left-radius"));
    expect(radius, slot).toBeGreaterThanOrEqual(height / 2);
  }
  await open(page, { host: ":root { --radius: 0px }" });
  for (const [testId, slot] of parts) {
    expect(await css(part(page, testId, slot), "border-top-left-radius"), slot).toBe("0px");
  }
});

test("tracks, fills and thumbs keep their colours on paper", async ({ page }) => {
  await open(page);
  await page.emulateMedia({ media: "print" });
  for (const [testId, slot] of [
    ["low", "slider-track"],
    ["low", "slider-range"],
    ["low", "slider-thumb"],
    ["progress-low", "progress-track"],
    ["progress-low", "progress-indicator"],
  ] as const) {
    expect(await css(part(page, testId, slot), "print-color-adjust"), slot).toBe("exact");
  }
});
