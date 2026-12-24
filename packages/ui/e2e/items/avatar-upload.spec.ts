import { expect, type Page, test } from "@playwright/test";
import type { AvatarUploadProps } from "../../src/components/ui/avatar-upload.js";
import { fixture } from "../support.js";

const load = fixture("../items/avatar-upload.fixture", "body { margin: 0 }");

declare global {
  interface Window {
    showUpload: (props?: Partial<AvatarUploadProps>, isSent?: boolean) => void;
    sentPicture: () => Promise<unknown[]>;
  }
}

/** A red picture of 900 by 600, as a file of the browser's own. */
async function photo(page: Page) {
  const data = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 600;
    const context = canvas.getContext("2d");
    if (context) {
      context.fillStyle = "#f00";
      context.fillRect(0, 0, 900, 600);
    }
    return canvas.toDataURL("image/png").split(",")[1] ?? "";
  });
  return { name: "ada.png", mimeType: "image/png", buffer: Buffer.from(data, "base64") };
}
async function open(page: Page, props: Partial<AvatarUploadProps> = {}, isSent = false) {
  await load(page);
  await page.evaluate(([props, isSent]) => window.showUpload(props, isSent), [
    props,
    isSent,
  ] as const);
  await expect(page.getByRole("group", { name: "Picture of Ada Lovelace" })).toBeVisible();
}
const chooser = (page: Page) => page.locator("[data-slot=avatar-upload-input]");
const change = (page: Page) => page.getByRole("button", { name: "Change picture of Ada Lovelace" });
const use = (page: Page) => page.getByRole("button", { name: "Use picture" });
const sent = (page: Page) => page.evaluate(() => window.sentPicture());

test("a chosen picture is cropped by keyboard and goes into the form, twice over", async ({
  page,
}) => {
  await open(page);
  expect(await sent(page)).toEqual([]);
  const file = await photo(page);
  for (const _ of [1, 2]) {
    await chooser(page).setInputFiles(file);
    await expect(use(page)).toBeFocused();
    await expect(use(page)).toBeEnabled();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(change(page)).toBeFocused();
    expect(await sent(page)).toEqual(["ada.webp", "image/webp", 512, 512, "red"]);
  }
});

test("the menu crops the present picture, and removes it", async ({ page }) => {
  await open(page);
  await change(page).click();
  await page.getByRole("menuitem", { name: "Crop" }).click();
  await expect(use(page)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(change(page)).toBeFocused();
  expect(await sent(page)).toEqual([]);

  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "Crop" }).press("Enter");
  await expect(use(page)).toBeEnabled();
  await use(page).click();
  await expect.poll(() => sent(page)).toEqual([expect.any(String), "image/webp", 300, 300, "blue"]);

  await change(page).click();
  await page.getByRole("menuitem", { name: "Remove" }).click();
  await expect(page.getByRole("button", { name: "Add a picture of Ada Lovelace" })).toBeFocused();
  expect(await sent(page)).toEqual([""]);
});

test("an upload that fails gives the picture back, and the focus stays with the work", async ({
  page,
}) => {
  await open(page, { crop: false, layout: "beside" }, true);
  await page.getByRole("button", { name: "Choose a picture" }).focus();
  await chooser(page).setInputFiles(await photo(page));
  const picture = page.getByRole("img", { name: "Ada Lovelace" });
  await expect(picture).toHaveAttribute("src", /^blob:/);
  await expect(page.getByRole("button", { name: "Cancel upload" })).toBeFocused();
  await page.evaluate(() => window.refuseUpload());
  await expect(page.getByText("The picture wasn’t uploaded.")).toBeVisible();
  await expect(picture).toHaveAttribute("src", /^data:/);
  await expect(page.getByRole("button", { name: "Choose a picture" })).toBeFocused();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("progressbar", { name: "Uploading the picture" })).toBeVisible();
});

test("a text file under a picture's name is refused", async ({ page }) => {
  await open(page);
  await chooser(page).setInputFiles({
    name: "notes.png",
    mimeType: "image/png",
    buffer: Buffer.from("only words"),
  });
  await expect(page.getByText("This file can’t be read as a picture.")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(await sent(page)).toEqual([]);
});
