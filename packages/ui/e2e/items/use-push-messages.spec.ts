import { expect, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-push-messages");

test("asks for nothing where no service worker is", async ({ page }) => {
  await page.addInitScript(() => {
    // A browser without a window says "denied", whatever it is told.
    Object.defineProperty(Notification, "permission", { get: () => "default" });
    Notification.requestPermission = () => Promise.reject(new Error("Asked"));
  });
  await open(page, "Messages");
  const status = page.getByRole("status");
  await expect(status).toHaveText("off");
  await page.getByRole("button").click();
  await expect(status).toHaveText("pending");
  await expect(status).toHaveText(/no service worker/);
});
