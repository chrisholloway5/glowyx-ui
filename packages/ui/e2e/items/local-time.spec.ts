import { expect, test } from "@playwright/test";
import { expectFitted, itemPage } from "./page.js";

const { open } = itemPage("local-time");

test("stays on one line in a box that is as wide as its words", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Fitted");
  await expect(page.locator("time").first()).toHaveText("24 Dec 2026, 10:00");
  await expectFitted(page);
});
