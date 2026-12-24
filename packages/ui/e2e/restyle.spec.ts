import { expect, type Page, test } from "@playwright/test";
import { fixture } from "./support.js";

test.use({ viewport: { width: 390, height: 800 } });

const open = fixture("display");

/** How many elements the browser looks at again at most, after the first button of the page is changed. */
async function lookedAt(page: Page, change: (button: HTMLElement) => void): Promise<number> {
  const client = await page.context().newCDPSession(page);
  const looked: number[] = [];
  client.on("Tracing.dataCollected", ({ value }) => {
    for (const { name, args } of value as { name: string; args: { elementCount?: number } }[])
      if (name === "UpdateLayoutTree") looked.push(args.elementCount ?? 0);
  });
  const done = new Promise((resolve) => client.once("Tracing.tracingComplete", resolve));
  await client.send("Tracing.start", {
    traceConfig: { includedCategories: ["devtools.timeline"] },
    transferMode: "ReportEvents",
  });
  const button = page.getByTestId("buttons").getByRole("button").first();
  await button.evaluate(change);
  await button.evaluate((button) => getComputedStyle(button).opacity);
  await client.send("Tracing.end");
  await done;
  expect(looked.length).toBeGreaterThan(0);
  return Math.max(...looked);
}

// What is dragged, counted up or drawn by script changes an inline style in every frame. A `[style]`
// inside a `:has()` of ours made Chrome look at the whole page again each time, 90 ms on a phone.
test("an inline style that changes leaves the rest of the page as it is", async ({ page }) => {
  await open(page);
  const looked = await lookedAt(page, (button) => {
    button.style.opacity = "0.9";
  });
  expect(looked).toBeLessThan(20);
});

// The value beside a slider, a clock, an answer that is being written. An `:empty` inside a `:has()`
// of ours did the same for these.
test("a text that changes leaves the rest of the page as it is", async ({ page }) => {
  await open(page);
  const looked = await lookedAt(page, (button) => {
    const words = document.createTreeWalker(button, NodeFilter.SHOW_TEXT).nextNode();
    if (words) words.nodeValue = "Another word";
  });
  expect(looked).toBeLessThan(20);
});
