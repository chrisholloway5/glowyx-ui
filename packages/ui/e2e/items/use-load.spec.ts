import { expect, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-load");

test("two parts ask once, and a request that is left is aborted @engines", async ({ page }) => {
  const asked: string[] = [];
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/rooms/*", async (route) => {
    const room = route.request().url().split("/").pop() ?? "";
    asked.push(room);
    if (room === "north") await held;
    await route.fulfill({ body: `${room} is free` }).catch(() => {});
  });
  await open(page, "Rooms");
  await expect.poll(() => asked).toEqual(["north"]);
  await page.getByRole("button", { name: "South" }).click();
  await expect(page.getByRole("paragraph")).toHaveText([
    "success south is free",
    "success south is free",
  ]);
  release();
  expect(asked).toEqual(["north", "south"]);
  await expect(page.getByRole("paragraph").first()).toHaveText("success south is free");
});
