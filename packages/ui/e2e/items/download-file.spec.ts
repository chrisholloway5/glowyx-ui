import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/download-file.fixture");

async function save(page: Page, name: string) {
  const button = page.getByRole("button", { name });
  await button.focus();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.keyboard.press("Enter"),
  ]);
  await expect(button).toBeFocused();
  // WebKit writes a space as an underscore on some systems.
  return {
    name: download.suggestedFilename().replace("_", " "),
    content: await readFile(await download.path()),
  };
}

test("saves text, data and a picture, and the focus stays @engines", async ({ page }) => {
  await open(page);
  const list = await save(page, "Save the list");
  expect([list.name, String(list.content)]).toEqual(["Visits 14-30.csv", "Day,Visits\r\n"]);

  const settings = await save(page, "Save the settings");
  expect([settings.name, String(settings.content)]).toEqual([
    "settings.json",
    '{\n  "theme": "dark"\n}',
  ]);

  const picture = await save(page, "Save the picture");
  expect(picture.name).toBe("chart.png");
  expect(picture.content.subarray(1, 4).toString()).toBe("PNG");
});
