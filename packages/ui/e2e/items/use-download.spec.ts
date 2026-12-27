import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-download");

test("a file lands on the disk under its name @engines", async ({ page }) => {
  await page.route("**/api/orders", (route) =>
    route.fulfill({
      headers: {
        "content-type": "text/csv",
        "content-disposition": "attachment; filename*=UTF-8''Caf%C3%A9%20orders.csv",
      },
      body: "a,b\n1,2\n",
    }),
  );
  await open(page, "Orders");
  const waiting = page.waitForEvent("download");
  await page.getByRole("button", { name: "Orders" }).click();
  const file = await waiting;
  // WebKit on Linux writes a space in the name as "_".
  expect(file.suggestedFilename().replace("_", " ")).toBe("Café orders.csv");
  expect(await readFile(await file.path(), "utf8")).toBe("a,b\n1,2\n");
  await expect(page.getByRole("paragraph")).toHaveText("success 8");
});
