import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-input-kind.fixture");
const tag = "@engines";

/** The window hears nothing of these. A listener that stops them wouldn't outlive `open`. */
const deafTo = (page: Page, types: string[]) =>
  page.evaluate((types) => {
    const add = window.addEventListener.bind(window) as (type: string, ...rest: unknown[]) => void;
    window.addEventListener = (type: string, ...rest: unknown[]) => {
      if (!types.includes(type)) add(type, ...rest);
    };
  }, types);

test.use({ hasTouch: true });

test("follows the hand from a finger to the mouse to the keyboard", { tag }, async ({
  page,
  browserName,
}) => {
  // WebKit's build for Linux calls a finger a mouse.
  const finger = browserName === "webkit" && process.platform === "linux" ? "mouse" : "touch";
  await open(page);
  const kind = page.getByTestId("kind");
  await expect(kind).toHaveText("nothing");
  const button = page.getByRole("button");
  await button.tap();
  await expect(kind).toHaveText(finger);
  await expect(page.getByTestId("asked")).toHaveText(finger);
  // The browser presses the box as well, with a second click.
  await page.getByText("Agree").tap();
  await expect(page.getByRole("checkbox")).toBeChecked();
  await expect(kind).toHaveText(finger);
  await page.getByText("Agree").click();
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await expect(kind).toHaveText("mouse");
  await page.getByLabel("Name").click();
  await page.keyboard.type("Ada");
  await expect(kind).toHaveText("mouse");
  await page.keyboard.press("Tab");
  await expect(kind).toHaveText("keyboard");
});

test("doesn't take a mouse for the keyboard when the browser doesn't name it", async ({ page }) => {
  // As the first click that an older Safari tells of: nothing was heard before, and it has no kind.
  await deafTo(page, ["pointerdown", "pointerup", "pointermove"]);
  await page.evaluate(() =>
    Object.defineProperty(PointerEvent.prototype, "pointerType", { get: () => undefined }),
  );
  await open(page);
  await page.getByRole("button").click();
  await expect(page.getByTestId("asked")).toHaveText("nothing");
});

test("takes a click without a pointer for the keyboard", async ({ page }) => {
  // As a screen reader sends it: the page hears of no key.
  await deafTo(page, ["keydown"]);
  await open(page);
  await page.getByRole("button").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("asked")).toHaveText("keyboard");
  await expect(page.getByTestId("kind")).toHaveText("keyboard");
});
