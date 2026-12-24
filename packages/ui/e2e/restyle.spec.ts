import { expect, test } from "@playwright/test";
import { fixture } from "./support.js";

test.use({ viewport: { width: 390, height: 800 } });

const open = fixture("display");

// What is dragged, counted up or drawn by script changes an inline style in every frame. A `[style]`
// inside a `:has()` of ours made Chrome look at the whole page again each time, 90 ms on a phone.
test("an inline style that changes leaves the rest of the page as it is", async ({ page }) => {
  await open(page);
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
  await page
    .getByTestId("buttons")
    .getByRole("button")
    .first()
    .evaluate((button) => {
      button.style.opacity = "0.9";
      return getComputedStyle(button).opacity;
    });
  await client.send("Tracing.end");
  await done;
  expect(looked.length).toBeGreaterThan(0);
  expect(Math.max(...looked)).toBeLessThan(20);
});
