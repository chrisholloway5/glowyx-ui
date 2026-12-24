import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/time-field.fixture");

test("a time is typed in one go, and a press changes AM to PM", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const part = (type: string) => page.locator(`[data-type=${type}] input`);
  await part("hour").click();
  await page.keyboard.type("230");
  await page.keyboard.type("p");
  await expect(page.locator("output")).toHaveText("14:30");
  await part("dayPeriod").click();
  await expect(page.locator("output")).toHaveText("02:30");
  // The parts are one Tab stop each, and Tab leaves behind the last.
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Next" })).toBeFocused();
});
