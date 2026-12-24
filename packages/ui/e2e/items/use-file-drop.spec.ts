import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-file-drop");

type Step = "dragEnter" | "dragOver" | "drop" | "dragCancel";

/** Drags files of this computer, as from its desktop. Only Chromium can be asked to. */
async function dragger(page: Page, files: string[]) {
  const client = await page.context().newCDPSession(page);
  const data = { items: [], files, dragOperationsMask: 1 };
  return async (type: Step, testId: string, y = 0.5) => {
    const box = await page.getByTestId(testId).boundingBox();
    if (!box) throw new Error(`${testId} isn't drawn`);
    const at = { x: box.x + box.width / 2, y: box.y + box.height * y };
    await client.send("Input.dispatchDragEvent", { type, ...at, data });
  };
}

function write(folder: string, name: string): string {
  mkdirSync(folder, { recursive: true });
  const path = join(folder, name);
  writeFileSync(path, "Hello");
  return path;
}

test("takes real files, without a flicker over what is inside", async ({ page }, info) => {
  await open(page, "Page");
  const drag = await dragger(page, [
    write(info.outputDir, "letter.txt"),
    write(info.outputDir, "sea.png"),
  ]);
  await drag("dragEnter", "beside");
  await expect(page.getByTestId("over")).toHaveText("false undefined");
  for (const y of [0.05, 0.3, 0.5, 0.7, 0.95]) await drag("dragOver", "area", y);
  await expect(page.getByTestId("over")).toHaveText("true undefined");
  await expect(page.getByTestId("flips")).toHaveText("1");
  await drag("drop", "area", 0.3);
  await expect(page.getByTestId("got")).toHaveText("drop: letter.txt not sea.png");
  await expect(page.getByTestId("over")).toHaveText("false undefined");
});

test("sees that nothing fits, and forgets files that leave", async ({ page }, info) => {
  await open(page, "Page");
  const drag = await dragger(page, [write(info.outputDir, "sea.png")]);
  await drag("dragEnter", "area");
  await drag("dragOver", "area");
  await expect(page.getByTestId("over")).toHaveText("true false");
  await drag("dragCancel", "area");
  await expect(page.getByTestId("over")).toHaveText("false undefined");
});

test("keeps the page when a file is dropped beside the area", async ({ page }, info) => {
  await open(page, "Page");
  const address = page.url();
  const drag = await dragger(page, [write(info.outputDir, "letter.txt")]);
  await drag("dragEnter", "beside");
  await drag("dragOver", "beside");
  await drag("drop", "beside");
  await page.waitForTimeout(300);
  expect(page.url()).toBe(address);
  await expect(page.getByTestId("got")).toHaveText("nothing");
});

test("reads a dropped folder, more than a hundred files and the folders in it", async ({
  page,
}, info) => {
  await open(page, "Page");
  const book = join(info.outputDir, "Book");
  for (let n = 1; n <= 120; n++) write(book, `page ${n}.txt`);
  write(join(book, "Art"), "sea.txt");
  const drag = await dragger(page, [book]);
  await drag("dragEnter", "area");
  await drag("dragOver", "area");
  await drag("drop", "area");
  const got = page.getByTestId("got");
  await expect(got).toContainText("drop: Book/Art/sea.txt,Book/page 1.txt,Book/page 2.txt");
  await expect(got).toContainText("Book/page 120.txt");
});
