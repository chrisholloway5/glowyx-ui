import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-item-list.fixture");

test("a row keeps what was typed while others come and move", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await page.getByLabel("Kim").fill("typed");
  await page.getByRole("button", { name: "Add" }).click();
  await page.getByRole("button", { name: "First: Kim" }).click();
  await expect(page.getByRole("textbox").first()).toHaveValue("typed");
  await expect(page.getByRole("textbox").first()).toHaveAccessibleName("Kim");
});
