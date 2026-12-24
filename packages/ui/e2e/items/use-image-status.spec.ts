import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-image-status.fixture");

test("knows pictures with and without a size, and broken ones, however early they came", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  for (const from of ["", "server-"]) {
    for (const [name, status] of [
      ["good", "loaded"],
      ["sizeless", "loaded"],
      ["broken", "error"],
    ]) {
      await expect(page.getByTestId(`${from}${name}`)).toHaveAttribute(
        "data-status",
        status as string,
      );
    }
  }
});

test("follows an img whose address changes", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const photo = page.getByTestId("changing");
  await expect(photo).toHaveAttribute("data-status", "loaded");
  await page.getByRole("button", { name: "Break" }).click();
  await expect(photo).toHaveAttribute("data-status", "error");
  await page.getByRole("button", { name: "Mend" }).click();
  await expect(photo).toHaveAttribute("data-status", "loaded");
});
