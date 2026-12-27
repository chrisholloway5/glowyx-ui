import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./two-person-release.fixture.js";

const open = fixture("../items/two-person-release.fixture");

test("is a table where there is room, and a list with the words where not", async ({ page }) => {
  await open(page);
  const wide = page.getByTestId("wide");
  const narrow = page.getByTestId("narrow");
  await expect(wide.getByRole("table")).toBeVisible();
  await expect(wide.getByRole("list")).toBeHidden();
  await expect(narrow.getByRole("table")).toBeHidden();
  await expect(narrow.getByRole("listitem")).toContainText("Before: empty");
  for (const box of [wide, narrow])
    expect(await box.evaluate((each) => each.scrollWidth - each.clientWidth)).toBe(0);
});
