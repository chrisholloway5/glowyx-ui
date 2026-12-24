import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 320, height: 640 } });

// React takes the name off an input and puts it back each time that it draws one, and a `:has()` of our
// Card and Field asks for names. Where a part that holds the whole page styles something in it by a
// `:has()` of its own, Chrome then looks at all of the page: 240 times while the variants of a slider
// opened, which stopped a phone for a minute.
test("a step of a slider leaves the rest of its page as it is", async ({ page }) => {
  await page.goto("/docs/components/slider/");
  await page.waitForLoadState("networkidle");
  const slider = page.locator("[data-panel-stage]").getByRole("slider").first();
  // The first one comes with the focus.
  await slider.press("ArrowRight");
  const client = await page.context().newCDPSession(page);
  const looked: number[] = [];
  client.on("Tracing.dataCollected", ({ value }) => {
    const events = value as unknown as { name: string; args: { elementCount?: number } }[];
    for (const { name, args } of events)
      if (name === "UpdateLayoutTree") looked.push(args.elementCount ?? 0);
  });
  const done = new Promise((resolve) => client.once("Tracing.tracingComplete", resolve));
  await client.send("Tracing.start", {
    traceConfig: { includedCategories: ["devtools.timeline"] },
    transferMode: "ReportEvents",
  });
  const before = await slider.inputValue();
  await slider.press("ArrowRight");
  await expect(slider).not.toHaveValue(before);
  await client.send("Tracing.end");
  await done;
  const all = await page.evaluate(() => document.querySelectorAll("*").length);
  expect(looked.length).toBeGreaterThan(0);
  expect(Math.max(...looked)).toBeLessThan(all / 4);
});
