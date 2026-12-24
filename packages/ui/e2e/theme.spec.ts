import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

const open = fixture("theme");

test("the browser's own parts follow the dark class", async ({ page }) => {
  const scheme = () =>
    page.getByLabel("Starts").evaluate((input) => getComputedStyle(input).colorScheme);
  await open(page);
  expect(await scheme()).toBe("light");
  await open(page, { dark: true });
  expect(await scheme()).toBe("dark");
});

test.describe("an app with a color-scheme of its own", () => {
  test.use({ colorScheme: "dark" });
  for (const [name, host] of [
    ["on html", "html { color-scheme: light dark }"],
    ["with Tailwind's class", "@layer utilities { :root { color-scheme: light dark } }"],
  ] as const) {
    test(`keeps it ${name}`, async ({ page }) => {
      const scheme = () =>
        page.locator("html").evaluate((html) => getComputedStyle(html).colorScheme);
      await open(page, { host });
      expect(await scheme()).toBe("light dark");
      await open(page, { host, dark: true });
      expect(await scheme()).toBe("dark");
    });
  }
});

/** Opens the dialog and the popover in turn, and reads the backdrop's colour and the popup's shadow. */
async function overlayLooks(page: Page) {
  await page.getByRole("button", { name: "Filters" }).click();
  const popup = page.locator("[data-slot=popover-content]");
  const shadow = await popup.evaluate((el) => getComputedStyle(el).boxShadow);
  await page.keyboard.press("Escape");
  await expect(popup).toHaveCount(0);
  await page.getByRole("button", { name: "Delete" }).click();
  const veil = page.locator("[data-slot=dialog-backdrop]");
  const backdrop = await veil.evaluate((el) => getComputedStyle(el).backgroundColor);
  return { backdrop, shadow: shadow.split(/, (?=\w+\()/).find((part) => part.includes("32px")) };
}

const light = {
  backdrop: "oklch(0.18 0.02 265 / 0.22)",
  shadow: "oklch(0.18 0.02 265 / 0.2) 0px 12px 32px 0px",
};
const dark = {
  backdrop: "oklch(0 0 0 / 0.6)",
  shadow: "oklch(0 0 0 / 0.5) 0px 12px 32px 0px",
};

test("the backdrop and the popups' shadow", async ({ page }) => {
  await open(page);
  expect(await overlayLooks(page)).toEqual(light);
  await open(page, { dark: true });
  expect(await overlayLooks(page)).toEqual(dark);
});

test.describe("an app that follows the system", () => {
  test.use({ colorScheme: "dark" });
  test("darkens the page behind a dialog with tokens in a media query", async ({ page }) => {
    const styles = readFileSync(join(import.meta.dirname, "../src/styles/tokens.css"), "utf8");
    const tokens = /\.dark \{([^}]*)\}/.exec(styles)?.[1] ?? "";
    await open(page, { host: `@media (prefers-color-scheme: dark) { :root {${tokens}} }` });
    expect(await overlayLooks(page)).toEqual(dark);
  });
});

test("without the two tokens, as in a copied component, both keep their light value", async ({
  page,
}) => {
  await open(page, { host: ":root { --overlay: initial; --popup-shadow: initial }" });
  expect(await overlayLooks(page)).toEqual(light);
});

// Dark mode by an attribute, or shadcn's older tokens: channels, which are no colour by themselves.
for (const foreground of ["oklch(0.985 0 0)", "0 0% 98%"]) {
  test(`darkens the page behind a dialog when --foreground is ${foreground}`, async ({ page }) => {
    await open(page, { host: `:root { --foreground: ${foreground} }` });
    expect(await overlayLooks(page)).toEqual(light);
  });
}

const own = ":root { --primary: rgb(0, 100, 0) } .dark { --primary: rgb(0, 200, 0) }";
for (const [where, css, order] of [
  ["above ours", own, "first"],
  ["in a layer", `@layer base { ${own} }`, "last"],
] as const) {
  test(`an app's own colours win from a stylesheet ${where}`, async ({ page }) => {
    for (const dark of [false, true]) {
      await open(page, { host: css, dark });
      if (order === "first")
        await page.evaluate(() =>
          document.head.prepend(document.styleSheets[1]?.ownerNode as Node),
        );
      const primary = page
        .locator("html")
        .evaluate((html) => getComputedStyle(html).getPropertyValue("--primary"));
      expect((await primary).trim()).toBe(dark ? "rgb(0, 200, 0)" : "rgb(0, 100, 0)");
    }
  });
}

/** The corners of a card, a dialog, a popover and an input. */
async function corners(page: Page) {
  const corner = (slot: string) =>
    page.locator(`[data-slot=${slot}]`).evaluate((el) => getComputedStyle(el).borderRadius);
  const [card, input] = [await corner("card"), await corner("input")];
  await page.getByRole("button", { name: "Filters" }).click();
  const popover = await corner("popover-content");
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-slot=popover-content]")).toHaveCount(0);
  await page.getByRole("button", { name: "Delete" }).click();
  return { card, dialog: await corner("dialog-content"), popover, input };
}

test("corners follow --radius, down to square", async ({ page }) => {
  await open(page);
  expect(await corners(page)).toEqual({
    card: "20px",
    dialog: "20px",
    popover: "16px",
    input: "14px",
  });
  for (const none of ["0", "0px"]) {
    await open(page, { host: `:root { --radius: ${none} }` });
    expect(await corners(page)).toEqual({
      card: "0px",
      dialog: "0px",
      popover: "0px",
      input: "0px",
    });
  }
});

test("a shadow root with our stylesheet has the theme's colours, light and dark", async ({
  page,
}) => {
  await open(page);
  // Nothing on the page around it may hand the widget its colours.
  await page.addStyleTag({
    content: ":root { --primary: initial; --primary-foreground: initial }",
  });
  const button = page.getByRole("button", { name: "Subscribe" });
  const background = () => button.evaluate((el) => getComputedStyle(el).backgroundColor);
  await expect.poll(background).toBe("oklch(0.5 0.22 265)");
  await page.locator("#widget").evaluate((host) => host.classList.add("dark"));
  await expect.poll(background).toBe("oklch(0.7 0.16 265)");
  // An app's own colours reach the widget once they are set on the element that holds it.
  await page.addStyleTag({ content: "#widget { --primary: rgb(255, 100, 180) }" });
  await expect.poll(background).toBe("rgb(255, 100, 180)");
});
