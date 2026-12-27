import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-composing.fixture");

test("follows composing and holds back its Enter", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const field = page.getByLabel("Message");
  const composing = page.getByTestId("composing");
  await field.focus();
  await field.dispatchEvent("compositionstart");
  await expect(composing).toHaveText("true");
  await field.dispatchEvent("keydown", { key: "Enter", isComposing: true });
  await field.dispatchEvent("compositionend");
  // What Safari sends after the end.
  await field.dispatchEvent("keydown", { key: "Enter", keyCode: 229 });
  await expect(composing).toHaveText("false");
  await expect(page.getByTestId("sent")).toHaveText("0");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("sent")).toHaveText("1");
});
