import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-media-query.fixture");

test("follows the window, the system and the printer", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 600 });
  await open(page);
  const says = (name: string) => expect(page.getByTestId(name));
  await says("wide").toHaveText("yes");
  await page.setViewportSize({ width: 767, height: 600 });
  await says("wide").toHaveText("no");
  await page.setViewportSize({ width: 768, height: 600 });
  await says("wide").toHaveText("yes");

  await says("dark").toHaveText("no");
  await page.emulateMedia({ colorScheme: "dark" });
  await says("dark").toHaveText("yes");

  await says("print").toHaveText("no");
  await page.emulateMedia({ media: "print" });
  await says("print").toHaveText("yes");
});
