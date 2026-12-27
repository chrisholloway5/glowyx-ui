import { expect, test } from "@playwright/test";
import { ecCertificate, rsaCertificate, rsaKey } from "../../test/certificates.js";
import { fixture } from "../support.js";

const open = fixture("../items/certificate-field.fixture");

const file = (name: string, text: string) => ({
  name,
  mimeType: "text/plain",
  buffer: Buffer.from(text),
});

test("reads two chosen files, keeps the key out of the page and fits at 320 px", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page);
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
  expect(await page.locator("#root").innerHTML()).not.toContain("PRIVATE");
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(over).toBeLessThanOrEqual(0);
});

test("the focus is in the field after Replace, by keyboard", async ({ page }) => {
  await open(page);
  const box = page.getByRole("textbox", { name: "Certificate" });
  await box.fill(rsaCertificate);
  await page.getByRole("button", { name: "Replace certificate" }).press("Enter");
  await expect(box).toBeFocused();
  await expect(box).toHaveValue("");
});

test("stays usable inside a Form and a Field", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await page.getByRole("textbox", { name: "Private key" }).fill("half a key");
  await page.getByRole("textbox", { name: "Certificate" }).fill(rsaCertificate);
  await expect(page.getByRole("button", { name: "Replace certificate" })).toBeVisible();
});

test("a key pasted into the wrong field doesn't come back with undo, nor by the button beside it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const certificate = page.getByRole("textbox", { name: "Certificate" });
  await certificate.focus();
  await page.evaluate(
    (text) => document.execCommand("insertText", false, text),
    `${rsaKey}${rsaCertificate}`,
  );
  await expect(page.getByText("The key fits the certificate").first()).toBeVisible();
  // The focus is on the name of the part, so that Enter takes nothing away.
  await expect(
    page.locator("[data-part=certificate] [data-slot=certificate-field-label]").first(),
  ).toBeFocused();
  await page.getByRole("button", { name: "Replace certificate" }).click();
  await expect(certificate).toBeFocused();
  for (let i = 0; i < 4; i++) await page.keyboard.press("ControlOrMeta+z");
  await page.getByRole("button", { name: "Replace private key" }).click();
  const key = page.getByRole("textbox", { name: "Private key" });
  await expect(key).toBeFocused();
  for (let i = 0; i < 4; i++) await page.keyboard.press("ControlOrMeta+z");
  await expect(key).toHaveValue("");
  await expect(certificate).not.toHaveValue(/PRIVATE/);
  await key.fill("half a secret");
  await expect(
    page.getByRole("button", { name: "Choose a file" }).last(),
  ).toHaveAccessibleDescription("Private key");
  expect(await page.locator("body").innerHTML()).not.toContain("half a secret");
});

test("a reset brings back the text it began with, also in what is sent", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const sent = () =>
    page.evaluate(() =>
      new FormData(document.querySelector("#second") as HTMLFormElement).get("old"),
    );
  // A form writes its line ends in its own way.
  const same = (text: unknown) => String(text).replaceAll("\r\n", "\n");
  expect(same(await sent())).toBe(ecCertificate);
  await page.getByRole("button", { name: "Replace the old one" }).click();
  await page.getByRole("textbox", { name: "Old one" }).fill(rsaCertificate);
  await expect.poll(async () => same(await sent())).toBe(rsaCertificate);
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.getByText("Örebro Ljus").first()).toBeVisible();
  await expect.poll(async () => same(await sent())).toBe(ecCertificate);
});
