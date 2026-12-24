import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const render = fixture("../items/voice-picker.fixture");

async function open(page: Page) {
  await page.route("https://glowyx.test/**", (route) =>
    route.request().url().endsWith("mp3")
      ? route.fulfill({ status: 404 })
      : route.fulfill({ contentType: "text/html", body: "" }),
  );
  await page.goto("https://glowyx.test/");
  await render(page);
}

test("opens at the chosen voice, and a sample plays without choosing", async ({ page }) => {
  await open(page);
  const picker = page.getByRole("combobox", { name: "Voice" });
  await picker.click();
  const popup = page.getByRole("dialog");
  const chosen = popup.getByRole("radio", { name: "Voice 30", exact: true });
  await expect(chosen).toBeInViewport();
  await expect(popup.getByRole("searchbox")).toBeVisible();

  await chosen.focus();
  await page.keyboard.press("Tab");
  const hear = popup.getByRole("button", { name: "Hear Voice 30" });
  await expect(hear).toBeFocused();
  await page.keyboard.press("Enter");
  const stop = popup.getByRole("button", { name: "Stop Voice 30" });
  await expect(stop).toBeFocused();
  await expect(popup.locator("[data-slot=voice-picker-progress]")).toBeVisible();
  // It goes back by itself once the sample is over.
  await expect(hear).toBeVisible({ timeout: 10_000 });

  await page.keyboard.press("ArrowDown");
  await expect(popup.getByRole("button", { name: "Hear Voice 31" })).toBeFocused();
  await expect(chosen).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(popup).toHaveCount(0);
  await expect(picker).toBeFocused();
  await expect(picker).toContainText("Voice 30");
});

test("the whole card chooses, but not its play button", async ({ page }) => {
  await open(page);
  const cards = page.getByRole("radiogroup", { name: "Cards" });
  const second = cards.getByRole("radio", { name: "Voice 2" });
  await cards.getByRole("button", { name: "Hear Voice 2" }).click();
  await expect(cards.getByText("The sample can’t be played")).toBeVisible();
  await expect(second).not.toBeChecked();
  const card = await cards.locator("[data-slot=voice-picker-item]").nth(1).boundingBox();
  if (!card) throw new Error("The card isn't there.");
  await page.mouse.click(card.x + card.width - 6, card.y + card.height - 6);
  await expect(second).toBeChecked();
});
