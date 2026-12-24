import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/free-shipping-meter.fixture");

for (const dir of ["ltr", "rtl"]) {
  test(`no two names meet, and none leaves the line, ${dir}`, async ({ page }) => {
    await open(page);
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, dir);
    const faults = await page.locator("[data-line]").evaluateAll((lines) =>
      lines.flatMap((line, at) => {
        const outer = line.getBoundingClientRect();
        const names = [...line.querySelectorAll("[data-slot=free-shipping-meter-name]")]
          .map((name) => name.getBoundingClientRect())
          .filter(({ width }) => width > 0);
        const isOut = names.some(
          ({ left, right, bottom }) =>
            left < outer.left - 0.5 || right > outer.right + 0.5 || bottom > outer.bottom + 0.5,
        );
        const meet = names.some((a, i) =>
          names
            .slice(i + 1)
            .some(
              (b) =>
                a.left < b.right - 0.5 &&
                b.left < a.right - 0.5 &&
                a.top < b.bottom - 0.5 &&
                b.top < a.bottom - 0.5,
            ),
        );
        return names.length === 0 || isOut || meet ? [`line ${at}`] : [];
      }),
    );
    expect(faults).toEqual([]);
  });
}

test("a light runs along the bar once when the goal is reached", async ({ page }) => {
  await open(page);
  const light = page.locator("#one [data-slot=free-shipping-meter-light]");
  const running = () => light.evaluate((el) => el.getAnimations().length);
  expect(await running()).toBe(0);
  await page.getByRole("button", { name: "More" }).click();
  await expect.poll(running).toBe(1);
  await expect.poll(running).toBe(0);
  await expect(page.locator("#one").getByRole("status")).toHaveText("You get free delivery");
});
