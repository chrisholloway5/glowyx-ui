import { expect, test } from "@playwright/test";
import { rsaCertificate, rsaKey } from "../../test/certificates.js";
import { openPiece } from "../pieces/page.js";
import { fixture } from "../support.js";

const inForm = fixture("../items/certificate-field.fixture");

const show = { id: "certificate-field", show: "certificate-field-pair" };
const file = (name: string, text: string) => ({
  name,
  mimeType: "text/plain",
  buffer: Buffer.from(text),
});

test("reads two chosen files, keeps the key out of the page and fits at 320 px", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openPiece(page, show);
  const choose = page.getByRole("button", { name: "Choose a file" });
  await expect(choose).toHaveCount(2);
  for (const [name, text] of [
    ["site.crt", rsaCertificate],
    ["site.key", rsaKey],
  ] as const) {
    const chooser = page.waitForEvent("filechooser");
    await choose.first().click();
    await (await chooser).setFiles(file(name, text));
  }
  await expect(page.getByText("The key fits the certificate")).toBeVisible();
  await expect(page.getByText("40:CE:CE", { exact: false })).toBeVisible();
  expect(await page.content()).not.toContain("PRIVATE");
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(over).toBeLessThanOrEqual(0);
});

test("the focus is in the field after Replace, by keyboard", async ({ page }) => {
  await openPiece(page, show);
  const box = page.getByRole("textbox", { name: "Certificate" });
  await box.fill(rsaCertificate);
  await page.getByRole("button", { name: "Replace certificate" }).press("Enter");
  await expect(box).toBeFocused();
  await expect(box).toHaveValue("");
});

test("stays usable inside a Form and a Field", { tag: "@engines" }, async ({ page }) => {
  await inForm(page);
  await page.getByRole("textbox", { name: "Private key" }).fill("half a key");
  await page.getByRole("textbox", { name: "Certificate" }).fill(rsaCertificate);
  await expect(page.getByRole("button", { name: "Replace certificate" })).toBeVisible();
});
