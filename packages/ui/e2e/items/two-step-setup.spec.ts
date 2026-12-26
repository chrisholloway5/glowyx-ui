import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "two-step-setup", show: "block" };

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const title = (page: Page) => page.getByRole("heading", { level: 1 });
const link = (page: Page) => page.getByRole("link", { name: "Open an app on this device" });
const picture = (page: Page) => page.getByRole("img", { name: /^Code to scan/ });

/** As far as the page with the picture. */
async function toApp(page: Page) {
  await button(page, "Go on").click();
  await expect(title(page)).toHaveText("Connect your app");
}
async function toCodes(page: Page) {
  await toApp(page);
  await page.getByRole("textbox", { name: "Code" }).focus();
  await page.keyboard.type("123456");
  await expect(title(page)).toHaveText("Save your recovery codes");
}

test("goes from the choice to the codes by the keyboard alone", { tag: "@engines" }, async ({
  page,
}) => {
  await openPiece(page, show);
  const app = page.getByRole("radio", { name: "Authenticator app" });
  await app.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: "Passkey or security key" })).toBeChecked();
  await page.keyboard.press("ArrowUp");
  await expect(app).toBeChecked();
  await button(page, "Go on").press("Enter");
  await expect(title(page)).toHaveText("Connect your app");
  await expect(title(page)).toBeFocused();
  await page.getByRole("textbox", { name: "Code" }).focus();
  await page.keyboard.type("111111");
  // The words stand in the page a second time, for a screen reader alone.
  await expect(page.locator("[data-slot=field-error]")).toContainText("That isn’t the code.");
  await page.keyboard.type("123456");
  await expect(title(page)).toHaveText("Save your recovery codes");
  await expect(title(page)).toBeFocused();
  await expect(
    page.getByRole("list", { name: "Recovery codes" }).getByRole("listitem"),
  ).toHaveCount(10);
});

test("saves the codes as a file, and lets nobody finish without them", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  await toCodes(page);
  await button(page, "Finish").click();
  await expect(page.getByText("Save them first, and tick this.")).toBeVisible();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    button(page, "Download").click(),
  ]);
  expect(file.suggestedFilename()).toBe("tolmere-recovery-codes.txt");
  const text = await readFile(await file.path(), "utf8");
  expect(text).toContain("ada@example.com");
  expect(text).toContain("K7M9-QX2P");
  await page.getByRole("checkbox").click();
  await button(page, "Finish").click();
  await expect(title(page)).toHaveText("The second step is on");
  await expect(page.getByText("K7M9-QX2P")).toHaveCount(0);
});

test("holds a link while the code is being checked, and asks about it beside the recovery codes", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  await toApp(page);
  // Any link of the page round it.
  await page.evaluate(() => {
    const away = Object.assign(document.createElement("a"), { href: "/elsewhere" });
    away.textContent = "Elsewhere";
    document.body.prepend(away);
  });
  const address = page.url();
  await page.getByRole("textbox", { name: "Code" }).focus();
  await page.keyboard.type("123456");
  await page.getByRole("link", { name: "Elsewhere" }).click();
  const question = page.getByRole("alertdialog");
  await expect(question).toBeVisible();
  expect(page.url()).toBe(address);
  await page.keyboard.press("Escape");
  await expect(question).toBeHidden();
  await expect(page.getByText("K7M9-QX2P")).toBeVisible();
});

test("keeps no recovery code anywhere once somebody has finished", { tag: "@engines" }, async ({
  page,
}) => {
  await openPiece(page, show);
  await toCodes(page);
  await page.getByRole("checkbox").click();
  await button(page, "Finish").click();
  await expect(title(page)).toHaveText("The second step is on");
  const kept = await page.evaluate(() =>
    JSON.stringify([
      document.documentElement.outerHTML,
      { ...localStorage },
      { ...sessionStorage },
      history.state,
      document.cookie,
      location.href,
    ]),
  );
  expect(kept).not.toContain("K7M9");
  expect(kept).not.toContain("TOLMERE2SAMPLEKEY");
});

test("on a phone has the way into an app first, and the picture one press away", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openPiece(page, show);
  await toApp(page);
  await expect(link(page)).toBeVisible();
  await expect(link(page)).toHaveAttribute("href", /^otpauth:\/\/totp\//);
  await expect(picture(page)).toBeHidden();
  const scan = button(page, "Scan from another device");
  await scan.click();
  await expect(picture(page)).toBeVisible();
  const [first, second] = await Promise.all([
    link(page).boundingBox(),
    picture(page).boundingBox(),
  ]);
  expect(first?.y).toBeLessThan(second?.y ?? 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(scan).toBeHidden();
  await expect(picture(page)).toBeVisible();
  await expect(link(page)).toBeVisible();
});

test("prints the codes and nothing else", async ({ page }) => {
  await page.addInitScript(() => {
    window.print = () => {
      window.dispatchEvent(new Event("beforeprint"));
      const seen = [...document.querySelectorAll("*")].filter(
        (one) => one.children.length === 0 && one.checkVisibility() && one.textContent?.trim(),
      );
      Object.assign(window, { printed: seen.map((one) => one.textContent) });
      window.dispatchEvent(new Event("afterprint"));
    };
  });
  await openPiece(page, show);
  await toCodes(page);
  await page.emulateMedia({ media: "print" });
  await page.evaluate(() => {
    const all = [...document.querySelectorAll("button")];
    all.find((one) => one.textContent === "Print")?.click();
  });
  const printed = () => page.evaluate(() => (window as unknown as { printed?: string[] }).printed);
  await expect.poll(printed).toContain("K7M9-QX2P");
  const text = (await printed())?.join(" ") ?? "";
  expect(text).toContain("Recovery codes for Tolmere, ada@example.com");
  expect(text).not.toContain("Finish");
  expect(text).not.toContain("Save your recovery codes");
});

test("without scripts: says so in place of the steps", async ({ browser, page }) => {
  await openPiece(page, show);
  const still = await withoutScripts(browser, page);
  await expect(still.getByText(/needs JavaScript/)).toBeVisible();
  await expect(button(still, "Go on")).toBeHidden();
  await still.context().close();
});
