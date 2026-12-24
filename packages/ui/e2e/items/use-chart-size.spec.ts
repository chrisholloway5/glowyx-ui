import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-chart-size");

test("a chart in a grid with auto rows keeps its height, however often it is resized", async ({
  page,
}) => {
  await open(page, "Grid");
  const size = page.getByTestId("cell-size");
  await expect(size).toHaveText("600 x 160");
  for (let width = 590; width >= 500; width -= 10) {
    await page.getByRole("button", { name: "Resize" }).click();
    await expect(size).toHaveText(`${width} x 160`);
  }
  expect((await page.getByTestId("cell").boundingBox())?.height).toBe(160);
});

test("a chart in a closed tab is measured when that opens, and keeps its size when it closes", async ({
  page,
}) => {
  await open(page, "Tabs");
  const size = page.getByTestId("panel-size");
  await expect(size).toHaveText("640 x 256 guessed");
  await page.getByRole("button", { name: "Tab" }).click();
  await expect(size).toHaveText("500 x 160");
  await page.getByRole("button", { name: "Tab" }).click();
  await expect(size).toHaveText("500 x 160");
});
