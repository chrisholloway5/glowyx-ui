import { expect, test } from "@playwright/test";
import { fixture } from "./support.js";

const open = fixture("hidden-inputs");

test("a part holds a hidden input by its name or our mark, whatever its style", async ({
  page,
}) => {
  await open(page);
  await expect(page.getByTestId("named")).toHaveCSS("position", "relative");
  await expect(page.getByTestId("marked")).toHaveCSS("position", "relative");
  await expect(page.getByTestId("unnamed")).toHaveCSS("position", "static");
});
