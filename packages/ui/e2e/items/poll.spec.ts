import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/poll.fixture");

/** Where each answer and its words stand. */
const rows = (poll: Locator) =>
  poll.locator("[data-slot=poll-option]").evaluateAll((options) =>
    options.map((option) => {
      const words = option.querySelector("[data-slot=poll-label]") as Element;
      const [a, b] = [option.getBoundingClientRect(), words.getBoundingClientRect()];
      return [a.x, a.y, a.width, a.height, b.x, b.y].map((n) => Math.round(n * 10) / 10);
    }),
  );

for (const [id, role] of [
  ["one", "radio"],
  ["several", "checkbox"],
] as const) {
  test(`nothing moves when the results come, ${role}`, { tag: "@engines" }, async ({ page }) => {
    await open(page);
    const poll = page.getByTestId(id);
    const before = { rows: await rows(poll), box: await poll.boundingBox() };
    await poll.getByRole(role, { name: "Friday" }).click();
    await poll.getByRole("button", { name: "Vote" }).click();
    await expect(poll.getByRole("list")).toBeVisible();
    expect({ rows: await rows(poll), box: await poll.boundingBox() }).toEqual(before);
  });
}

test("by the keyboard: vote, hear it, change it", async ({ page }) => {
  await open(page);
  const poll = page.getByTestId("one");
  await poll.getByRole("radio").first().focus();
  await page.keyboard.press("ArrowDown");
  await expect(poll.getByRole("radio", { name: /^Thursday/ })).toBeChecked();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(poll.getByRole("list")).toBeFocused();
  await expect(poll.getByRole("status")).toContainText("Voted for Thursday");
  // The next stop is the button after the list.
  await page.keyboard.press("Tab");
  await expect(poll.getByRole("button", { name: "Change my vote" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(poll.getByRole("radio", { name: /^Thursday/ })).toBeFocused();
});

test("the bars grow to their share, from the side the text begins", async ({ page }) => {
  await open(page, { dir: "rtl" });
  const poll = page.getByTestId("one");
  await poll.getByRole("radio", { name: "Friday" }).click();
  await poll.getByRole("button", { name: "Vote" }).click();
  const bar = poll.locator("[data-slot=poll-bar]").last();
  const share = () =>
    bar.evaluate((node) => {
      const track = node.parentElement?.getBoundingClientRect() as DOMRect;
      const own = node.getBoundingClientRect();
      return [Math.round((own.width / track.width) * 100), Math.round(track.right - own.right)];
    });
  // 30 of 82.
  await expect.poll(share).toEqual([37, 0]);
});

test("it closes at its time and hands on the focus", async ({ page }) => {
  await open(page);
  const poll = page.getByTestId("closing");
  await page.getByRole("button", { name: "Close soon" }).click();
  await poll.getByRole("radio", { name: "Friday" }).focus();
  await expect(poll.getByRole("list")).toBeFocused();
  await expect(poll.getByRole("status")).toHaveText("Closed");
  await expect(poll.getByRole("button")).toHaveCount(0);
});
