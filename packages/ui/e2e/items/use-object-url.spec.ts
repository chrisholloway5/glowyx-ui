import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-object-url.fixture");

/** Whether the browser still finds a file at the address. */
const works = (page: Page, url: string) =>
  page.evaluate(
    (url) =>
      fetch(url).then(
        () => true,
        () => false,
      ),
    url,
  );
const press = (page: Page, name: string) => page.getByRole("button", { name }).click();

test("a chosen picture shows, and its address ends with it @engines", async ({ page }) => {
  await open(page);
  const picture = page.getByRole("img");
  const address = async () => (await picture.getAttribute("src")) ?? "";
  const loads = (times: number) =>
    expect.poll(() => page.evaluate(() => window.said)).toEqual(Array(times).fill("loaded"));

  await press(page, "Red");
  await loads(1);
  const red = await address();
  expect(await works(page, red)).toBe(true);

  await press(page, "Blue");
  await loads(2);
  const blue = await address();
  expect(blue).not.toBe(red);
  expect(await works(page, blue)).toBe(true);
  await expect.poll(() => works(page, red)).toBe(false);

  // After an empty while, nothing may ask for the address that is gone.
  await press(page, "None");
  await expect.poll(() => works(page, blue)).toBe(false);
  await press(page, "Red");
  await loads(3);
});

test("no frame is painted without the picture's address", async ({ page }) => {
  await open(page);
  const painted = await page.evaluate(async () => {
    const [red] = document.querySelectorAll("button");
    red?.click();
    await new Promise(requestAnimationFrame);
    return document.querySelector("main")?.textContent.includes("Loading");
  });
  expect(painted).toBe(false);
});

test("a download goes on when the press takes its link away", async ({ page }) => {
  await open(page);
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Save" }).click();
  await expect(page.getByText("Closed")).toBeVisible();
  expect(await readFile(await (await download).path(), "utf8")).toBe("Oat milk");
});
