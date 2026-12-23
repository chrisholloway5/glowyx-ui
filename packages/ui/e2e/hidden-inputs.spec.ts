import { expect, test } from "@playwright/test";
import { fixture } from "./support.js";

const open = fixture("hidden-inputs");

// Safari misses a style that changes later, so a control that gets its name after the first render is held by the
// name alone. Any browser can check that the rule reads it.
test("a part holds a hidden input by its name, whatever its style", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("named")).toHaveCSS("position", "relative");
  await expect(page.getByTestId("unnamed")).toHaveCSS("position", "static");
});
