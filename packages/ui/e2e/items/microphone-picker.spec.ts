import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const render = fixture("../items/microphone-picker.fixture");

const listening = () => (window as unknown as { listening: () => number }).listening();

test("asks at a press, tests each microphone in the open list, and turns them off", async ({
  page,
}) => {
  await page.route("https://glowyx.test/", (route) =>
    route.fulfill({ contentType: "text/html", body: "" }),
  );
  await page.goto("https://glowyx.test/");
  await render(page);
  const allow = page.getByRole("button", { name: "Allow microphone" });
  await expect(allow).toBeVisible();
  expect(await page.evaluate(listening)).toBe(0);
  await allow.press("Enter");

  // The button is gone, and the focus went on to what took its place.
  const picker = page.getByRole("combobox", { name: "Microphone" });
  await expect(picker).toBeFocused();
  await expect.poll(() => page.evaluate(listening)).toBe(0);

  await picker.press("Enter");
  const meter = page.getByRole("meter", { name: "Input level" });
  await expect.poll(() => page.evaluate(listening)).toBe(1);
  await expect(meter).toHaveAttribute("aria-valuenow", "0");
  await expect(page.getByText("No sound yet")).toBeVisible({ timeout: 10_000 });

  // The list stays, so that the other one can be heard at once.
  await page.getByRole("option", { name: "Loud Mic" }).click();
  await expect(picker).toHaveText("Loud Mic");
  await expect
    .poll(async () => Number(await meter.getAttribute("aria-valuenow")))
    .toBeGreaterThan(25);
  await expect(page.getByText("We can hear you")).toBeVisible({ timeout: 10_000 });
  await expect.poll(() => page.evaluate(listening)).toBe(1);

  await page.keyboard.press("Escape");
  await expect(meter).toHaveCount(0);
  await expect(picker).toBeFocused();
  await expect.poll(() => page.evaluate(listening)).toBe(0);
});
