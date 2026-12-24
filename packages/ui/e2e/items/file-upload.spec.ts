import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("file-upload");

const text = (name: string, size = 5) => ({
  name,
  mimeType: "text/plain",
  buffer: Buffer.alloc(size, "a"),
});

/** Chooses files as people do: by the button and the browser's own dialog. */
async function choose(page: Page, files: ReturnType<typeof text>[]) {
  const dialog = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Choose files" }).click();
  await (await dialog).setFiles(files);
}

/** Drags a file of this computer, as from its desktop. Only Chromium can be asked to. */
async function dragger(page: Page, file: string) {
  const client = await page.context().newCDPSession(page);
  const data = { items: [], files: [file], dragOperationsMask: 1 };
  return async (type: "dragEnter" | "dragOver" | "drop" | "dragCancel", target: string) => {
    const box = await page.locator(target).boundingBox();
    if (!box) throw new Error(`${target} isn't drawn`);
    const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await client.send("Input.dispatchDragEvent", { type, ...at, data });
  };
}

function write(folder: string, name: string): string {
  mkdirSync(folder, { recursive: true });
  const path = join(folder, name);
  writeFileSync(path, "Hello");
  return path;
}

test("the form sends what the list shows, after a removal and a reset too", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "InForm");
  const sent = async () => {
    await page.getByRole("button", { name: "Send" }).click();
    return page.getByTestId("sent");
  };
  await choose(page, [text("one.txt", 1), text("two.txt", 2)]);
  await choose(page, [text("three.txt", 3)]);
  await expect(await sent()).toHaveText("one.txt 1, two.txt 2, three.txt 3, id 7");
  await page.getByRole("button", { name: "Remove two.txt" }).click();
  await page.getByRole("button", { name: "Remove Old.pdf" }).click();
  await expect(await sent()).toHaveText("one.txt 1, three.txt 3");
  // The very same one again.
  await choose(page, [text("two.txt", 2)]);
  await expect(await sent()).toHaveText("one.txt 1, three.txt 3, two.txt 2");
  await page.getByRole("button", { name: "Start again" }).click();
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await expect(await sent()).toHaveText("id 7");
  await page.getByRole("button", { name: "Remove Old.pdf" }).click();
  // A plain empty file input would send a file without a name.
  await expect(await sent()).toHaveText("empty");
});

test("takes a dropped file, on the list too, and lets none beside it leave the page", async ({
  page,
}, info) => {
  await open(page, "InForm");
  const address = page.url();
  const drag = await dragger(page, write(info.outputDir, "letter.txt"));
  const zone = page.locator("[data-slot=file-upload-dropzone]");
  const height = (await zone.boundingBox())?.height;
  await drag("dragEnter", "[data-slot=file-upload-dropzone]");
  await drag("dragOver", "[data-slot=file-upload-dropzone]");
  await expect(zone).toContainText("Let go to add them");
  expect((await zone.boundingBox())?.height).toBe(height);
  await drag("dragOver", "[data-testid=beside]");
  await expect(zone).toContainText("Drop files here");
  await drag("drop", "[data-testid=beside]");
  await drag("dragEnter", "[data-slot=file-item]");
  await drag("dragOver", "[data-slot=file-item]");
  await drag("drop", "[data-slot=file-item]");
  await expect(page.getByRole("listitem")).toHaveCount(2);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByTestId("sent")).toHaveText("letter.txt 5, id 7");
  expect(page.url()).toBe(address);
});

test("covers the window while files are held above it, and says when they don't fit", async ({
  page,
}, info) => {
  await open(page, "Anywhere");
  const zone = page.locator("[data-slot=file-upload-dropzone]");
  await expect(zone).toHaveCount(0);
  const drag = await dragger(page, write(info.outputDir, "letter.txt"));
  await drag("dragEnter", "[data-testid=beside]");
  await drag("dragOver", "[data-testid=beside]");
  const box = await zone.boundingBox();
  const view = page.viewportSize();
  expect([box?.x, box?.y, box?.width, box?.height]).toEqual([0, 0, view?.width, view?.height]);
  await page.screenshot({ path: join(info.outputDir, "page.png") });
  await drag("drop", "[data-testid=beside]");
  await expect(zone).toHaveCount(0);
  await expect(page.getByRole("listitem")).toHaveCount(1);
});

test("a form without the file it needs says so and goes to the button", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Required");
  await page.getByRole("button", { name: "Send" }).click();
  const button = page.getByRole("button", { name: "Choose a file" });
  await expect(button).toBeFocused();
  await expect(page.locator("[data-slot=field-error]")).toBeVisible();
  // The label leads to it as well.
  await page.getByRole("button", { name: "Send" }).focus();
  await page.locator("[data-slot=field-label]").click();
  await expect(button).toBeFocused();
});

test("the crosses hand on the focus in a narrow grid, and nothing sticks out", async ({ page }) => {
  await open(page, "Narrow");
  const root = page.locator("[data-slot=file-upload]");
  expect(await root.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
  await page.getByRole("button", { name: "Remove Lease.pdf" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Remove Terrace.png" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /^Remove Minutes/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Choose files" })).toBeFocused();
});
