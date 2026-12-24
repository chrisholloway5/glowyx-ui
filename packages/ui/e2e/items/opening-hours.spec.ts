import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/opening-hours.fixture");

test.use({ timezoneId: "America/New_York" });

test("goes by the clocks of the place and moves on with the time", {
  tag: "@engines",
}, async ({ page }) => {
  // London still has winter time here, and New York summer time already: four hours, and not five.
  await page.clock.install({ time: new Date("2027-03-19T17:20:00Z") });
  await open(page);
  const status = page.locator("[data-slot=status-label]");
  await expect(status).toHaveText("Open, closes at 18:00 (local time)");
  await page.clock.runFor("11:00");
  await expect(status).toHaveText("Closes soon, at 18:00 (local time)");
  await page.clock.runFor("30:00");
  await expect(status).toHaveText("Closed, opens Monday at 09:00 (local time)");
  await expect(page.getByRole("rowheader", { name: "Monday to Friday" })).toHaveAttribute(
    "aria-current",
    "date",
  );
});
