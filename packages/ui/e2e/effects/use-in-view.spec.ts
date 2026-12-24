import { expect, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-in-view");

test("useInView notices an element that mounts late, and that it goes away", async ({ page }) => {
  await open(page, "LateSection");
  const answer = page.getByTestId("late");
  const load = page.getByRole("button", { name: "Load" });
  await expect(answer).toHaveText("false");
  await load.click();
  await expect(answer).toHaveText("true");
  await load.click();
  await expect(answer).toHaveText("false");
});
