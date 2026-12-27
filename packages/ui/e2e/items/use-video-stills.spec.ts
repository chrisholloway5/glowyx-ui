import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-video-stills.fixture", "body{margin:0}");

test("takes the right pictures out of a recording that doesn't know its length", async ({
  page,
  browserName,
}) => {
  // Firefox can't jump about in a film that it has just recorded, and WebKit records none here.
  test.skip(browserName !== "chromium", "this browser can't make the film for the test");
  await open(page);
  await expect(page.getByTestId("status")).toHaveText("idle");
  await page.getByRole("button", { name: "Record" }).click();
  await expect(page.getByTestId("status")).toHaveText("done");
  // The size follows the film, and the list its own order.
  await expect(page.locator("output")).toHaveText("blue 100x56,red 100x56,blue 100x56");
  const duration = Number(await page.getByTestId("duration").innerText());
  expect(duration).toBeGreaterThan(1.5);
  expect(duration).toBeLessThan(3);
  for (const image of await page.locator("img").all()) {
    expect(await image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBe(100);
  }
  await page.getByRole("button", { name: "Break" }).click();
  await expect(page.getByTestId("status")).toHaveText("error");
  await expect(page.locator("img")).toHaveCount(0);
});
