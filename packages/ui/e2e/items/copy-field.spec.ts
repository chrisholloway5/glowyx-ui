import { expect, type Page } from "@playwright/test";
import { test } from "../clipboard.js";
import { fixture } from "../support.js";

const render = fixture("../items/copy-field.fixture");
const secret = "sk_example_71c0be2d9a834f2a";

async function open(page: Page) {
  await page.route("https://glowyx.test/", (route) =>
    route.fulfill({ contentType: "text/html", body: "" }),
  );
  await page.goto("https://glowyx.test/");
  await render(page);
}

async function paste(page: Page): Promise<string> {
  const field = page.getByLabel("Paste here");
  await field.fill("");
  await field.press("ControlOrMeta+V");
  return field.inputValue();
}

test("copies what is hidden without showing it", async ({ page }) => {
  await open(page);
  // The clipboard is written later than the click: the field says when it is there.
  const copy = async (name: string) => {
    const button = page.getByRole("button", { name });
    await button.click();
    await expect(page.locator("[data-slot=copy-field]", { has: button })).toHaveAttribute(
      "data-copied",
      "",
    );
    return paste(page);
  };
  expect(await copy("Copy Key")).toBe(secret);
  await expect(page.locator("main")).not.toContainText(secret);
  expect(await copy("Copy Link")).toBe("https://example.com/join/quiet-harbour-27");
});

test("shows and marks the text where the browser refuses, so that the keys copy it", async ({
  page,
}) => {
  await open(page);
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error("refused"));
    document.execCommand = () => false;
  });
  await page.getByRole("button", { name: "Copy Key" }).click();
  await expect(page.getByText(/^Press .+ to copy$/).first()).toBeVisible();
  await page.keyboard.press("ControlOrMeta+C");
  expect(await paste(page)).toBe(secret);
});
