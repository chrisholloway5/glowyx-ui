import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-device-tilt");

test("hears how the device is held, once it may", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium has sensors for a test");
  await context.grantPermissions(["accelerometer", "gyroscope"]);
  const session = await context.newCDPSession(page);
  const hold = (beta: number, gamma: number) =>
    session.send("DeviceOrientation.setDeviceOrientationOverride", { alpha: 0, beta, gamma });
  await hold(20, 30);
  await open(page, "Level");
  await page.getByRole("button", { name: "Measure" }).click();
  await expect(page.getByRole("status")).toHaveText("on");
  await expect(page.getByTestId("tilt")).toHaveText("20 30");
  await hold(-5, 1);
  await expect(page.getByTestId("tilt")).toHaveText("-5 1");
  await page.getByRole("button", { name: "Stop" }).click();
  await hold(40, 40);
  await expect(page.getByRole("status")).toHaveText("idle");
  await expect(page.getByTestId("tilt")).toHaveText("-5 1");
});

test("says so when it may not", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium asks here");
  await open(page, "Level");
  await page.getByRole("button", { name: "Measure" }).click();
  await expect(page.getByRole("status")).toHaveText("refused");
});

test("says that there is no sensor in a computer @engines", async ({ page, browserName }) => {
  test.skip(browserName === "firefox", "it says in the console that sensors are out of date");
  if (browserName === "chromium") {
    await page.context().grantPermissions(["accelerometer", "gyroscope"]);
  }
  await open(page, "Level");
  await page.getByRole("button", { name: "Measure" }).click();
  await expect(page.getByRole("status")).toHaveText("unavailable");
});
