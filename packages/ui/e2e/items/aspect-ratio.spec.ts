import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

// An app's own reset, which would give a picture its natural height.
const open = fixture("../items/aspect-ratio.fixture", "img{max-width:100%;height:auto}");

const size = (page: Page, name: string, child = "") =>
  page.getByTestId(name).evaluate((el, child) => {
    const { width, height } = (child ? el.querySelector(child) : el)?.getBoundingClientRect() ?? {};
    return [width, height];
  }, child);

test("holds its shape without a picture, and a large one fills it", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  expect(await size(page, "empty")).toEqual([300, 200]);
  for (const name of ["picture", "source"]) {
    expect(await size(page, name), name).toEqual([300, 200]);
    expect(await size(page, name, "img"), name).toEqual([300, 200]);
  }
  expect(await size(page, "frame")).toEqual([300, 300]);
  expect(await size(page, "frame", "iframe")).toEqual([300, 300]);
});

test("grows with text, also over a picture", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  for (const name of ["text", "caption", "least with text"]) {
    const [, text = 0] = await size(page, name, "p");
    expect(text, name).toBeGreaterThan(130);
    await expect.poll(async () => (await size(page, name))[1], name).toBeGreaterThanOrEqual(text);
  }
  expect(await size(page, "caption", "img")).toEqual(await size(page, "caption"));
});

test("keeps a least height, and follows a height that is given", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await expect.poll(() => size(page, "least")).toEqual([300, 180]);
  expect(await size(page, "by height")).toEqual([150, 100]);
});

test("what isn't a picture lies on top of it and can be pressed", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Play" }).click({ trial: true });
});
