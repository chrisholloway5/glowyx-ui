import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";
import { expectFitted } from "./page.js";

const open = fixture("../items/relative-time.fixture");

test("says the same in every engine, and goes on with the clock", { tag: "@engines" }, async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-24T13:00:00Z") });
  await open(page);
  const seen = () =>
    page
      .getByTestId("words")
      .locator("time")
      .evaluateAll((times) => times.map((time) => time.firstChild?.textContent));
  const french = "il y a 3 heures";
  await expect.poll(seen).toEqual(["3 hours ago", "3 hr. ago", "3h", french, "לפני 3 שעות"]);
  await page.clock.fastForward("01:00:00");
  await expect
    .poll(async () => (await seen()).slice(0, 3))
    .toEqual(["4 hours ago", "4 hr. ago", "4h"]);
});

test("keeps its own direction in a right-to-left page", { tag: "@engines" }, async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-24T13:00:00Z") });
  await open(page, { dir: "rtl" });
  const [number, word] = await page
    .getByText("3 hours ago", { exact: true })
    .first()
    .evaluate((time) => {
      const text = time.firstChild as Text;
      return [0, 2].map((at) => {
        const range = document.createRange();
        range.setStart(text, at);
        range.setEnd(text, at + 1);
        return range.getBoundingClientRect().left;
      });
    });
  expect(number).toBeLessThan(word ?? 0);
});

test("stays on one line in a box that is as wide as its words", { tag: "@engines" }, async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-24T13:00:00Z") });
  await open(page);
  await expect(page.getByTestId("tooltip")).toHaveText("3 hours ago");
  await expectFitted(page);
});

test("shows the full date on focus and hides it on Escape", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-24T13:00:00Z") });
  await open(page);
  await page.keyboard.press("Tab");
  const time = page.getByTestId("tooltip");
  await expect(time).toBeFocused();
  const popup = page.locator("[data-slot=tooltip-content]");
  await expect(popup).toHaveText(/^Thursday, December 24, 2026 at 11:00\sAM GMT\+1$/);
  await page.keyboard.press("Escape");
  await expect(popup).toHaveCount(0);
  await expect(time).toBeFocused();
});
