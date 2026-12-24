import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

// The app's bar, as useEdgeInset would write it.
const open = fixture("../items/comment.fixture", ":root { --glowyx-inset-top: 60px }");

test("a link opens the fold and brings the comment below the bar", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const fold = page.getByRole("region", { name: "Far" }).getByRole("button", { name: "2 replies" });
  await expect(fold).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("link", { name: "To the far one" }).click();
  await expect(fold).toHaveAttribute("aria-expanded", "true");
  const far = page.getByRole("article", { name: "Li Wei" }).last();
  await expect(far).toHaveAttribute("data-target", "");
  await expect
    .poll(async () => {
      const { y = -1 } = (await far.boundingBox()) ?? {};
      return y >= 60 && y < 500;
    })
    .toBe(true);
  await expect(far).not.toHaveAttribute("data-target", { timeout: 4000 });
});

test("an answer is there at once, and in its place when it has arrived", async ({ page }) => {
  await open(page);
  const thread = page.getByRole("region", { name: "Sent" });
  const reply = thread.getByRole("button", { name: "Reply to Tomás Rey" });
  await reply.click();
  const box = thread.getByRole("textbox");
  await expect(box).toBeFocused();
  await page.keyboard.type("Hello there");
  await page.keyboard.press("Control+Enter");
  await expect(thread.getByRole("article", { name: "Mia Lund" })).toContainText("Sending");
  // The box has gone, and the focus with it to where it came from.
  await expect(reply).toBeFocused();
  await expect(thread.getByRole("button", { name: "1 reply" })).toBeVisible();
  await expect(thread.getByText("Hello there")).toHaveCount(1);
  await expect(thread.getByText("Sending")).toHaveCount(0);
});

test("the line beside replies folds them, and Tab passes it by", async ({ page }) => {
  await open(page);
  const thread = page.getByRole("region", { name: "Deep" });
  const line = thread.locator("[data-slot=comment-line]").first();
  expect((await line.boundingBox())?.width).toBe(24);
  await expect(line).toHaveAttribute("tabindex", "-1");
  // Beside the first reply's own picture there are others, so press near the top.
  await line.click({ position: { x: 12, y: 40 } });
  await expect(thread.getByRole("button", { name: "3 replies" })).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  await expect(thread.getByText("Two")).toBeHidden();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });
  test("the deepest reply has room for words, and long ones wrap", async ({ page }) => {
    await open(page);
    const body = page.getByText(/^https:/);
    expect((await body.boundingBox())?.width).toBeGreaterThan(180);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});
