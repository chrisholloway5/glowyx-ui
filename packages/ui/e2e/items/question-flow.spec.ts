import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/question-flow.fixture", "body{margin:0}");
const question = (page: Page, name: string) => page.getByRole("group", { name });

test("arrow keys only move, Enter and letters go on, and the focus goes along", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await page.getByRole("radio", { name: "Office" }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: "Home" })).toBeChecked();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: "Train" })).toBeChecked();
  await page.waitForTimeout(500);
  await expect(question(page, "Where do you work?")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(question(page, "What is your name?")).toBeFocused();
  await expect(question(page, "Where do you work?")).toBeHidden();

  // Whoever begins to write means the field, and loses no letter.
  await page.keyboard.type("Ada");
  await expect(page.getByRole("textbox")).toHaveValue("Ada");
  await page.keyboard.press("Enter");
  await expect(question(page, "Where do you live?")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Thank you")).toBeVisible();
});

test("a press goes on, and the browser's Back comes back to the answer", {
  tag: "@engines",
}, async ({ page }) => {
  // An empty page has no history in WebKit, so this one has an address.
  const address = "http://glowyx.test/";
  await page.route(address, (route) => route.fulfill({ contentType: "text/html", body: "" }));
  await page.goto(address);
  await open(page);
  await page.getByText("Home").click();
  await expect(question(page, "What is your name?")).toBeFocused();
  await page.goBack();
  await expect(question(page, "Where do you work?")).toBeFocused();
  await expect(page.getByRole("radio", { name: "Home" })).toBeChecked();
  await page.keyboard.press("a");
  await expect(question(page, "What is your name?")).toBeFocused();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("radio", { name: "Office" })).toBeChecked();
});

test("a double click on Next skips no question", async ({ page }) => {
  await open(page);
  await page.getByText("Home").click();
  await expect(question(page, "What is your name?")).toBeFocused();
  await page.getByRole("button", { name: "Next" }).dblclick();
  await expect(question(page, "Where do you live?")).toBeVisible();
});

test("the next question slides, but not with reduced motion", async ({ page }) => {
  await open(page);
  const moves = () =>
    question(page, "What is your name?").evaluate((element) =>
      element.getAnimations().map((each) => (each as CSSTransition).transitionProperty),
    );
  for (const [reducedMotion, expected] of [
    ["no-preference", ["opacity", "translate"]],
    ["reduce", ["opacity"]],
  ] as const) {
    await page.emulateMedia({ reducedMotion });
    await open(page);
    await page.evaluate(() => {
      // Slow enough to be seen on any computer.
      const style = document.createElement("style");
      style.textContent = "fieldset{transition-duration:5s!important}";
      document.head.append(style);
    });
    await page.getByText("Home").click();
    await expect(question(page, "What is your name?")).toBeFocused();
    expect((await moves()).sort()).toEqual(expected);
  }
});
