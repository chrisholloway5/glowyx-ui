import { expect, test } from "@playwright/test";
import { placesOnScreen } from "./engines.js";
import { itemPage } from "./page.js";

const { open } = itemPage("use-idle");

test("hears a mouse, but not a script that scrolls, and tells the other tab", async ({
  page,
  context,
}) => {
  await open(page, "Page");
  const other = await context.newPage();
  await placesOnScreen(other);
  await open(other, "Page");
  const here = expect(page.locator("output").first());
  const there = expect(other.locator("output").first());
  await here.toHaveText("away");
  await there.toHaveText("away");
  await other.evaluate(() => window.scrollTo(0, 500));
  await other.waitForTimeout(200);
  await there.toHaveText("away");
  await other.mouse.move(50, 50, { steps: 3 });
  await there.toHaveText("here");
  await here.toHaveText("here");
  await here.toHaveText("away");
  await expect(page.getByTestId("calls")).toHaveText("2");
});
