import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-shrink-images.fixture", "body{margin:0}");

test("writes real pictures smaller, and leaves what it can't @engines", async ({
  page,
  browserName,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Shrink" }).click();
  // Chromium writes a picture when it has nothing else to do, which can take a second for each.
  await expect(page.locator("output")).not.toBeEmpty({ timeout: 20_000 });
  const [wide, tall, small, broken] = JSON.parse(await page.locator("output").innerText());
  expect(wide).toMatchObject({ name: "wide.jpg", size: "600x300", changed: true, smaller: true });
  // Still transparent, in the type that this browser can write.
  const name = browserName === "webkit" ? /^tall\.(png|webp)$/ : /^tall\.webp$/;
  expect(tall).toMatchObject({ size: "300x600", changed: true, smaller: true, clear: true });
  expect(tall.name).toMatch(name);
  // Never made larger.
  expect(small.size).toBe("80x40");
  expect(broken).toMatchObject({ name: "broken.jpg", changed: false, broken: true });
  // It counts up. Two that are ready in the same moment are one step on the screen.
  await expect(page.locator("p")).toHaveText(
    /^0\/0 0\/4(?= [1-3])( 1\/4)?( 2\/4)?( 3\/4)?( 4\/4)? 0\/0$/,
  );
});
