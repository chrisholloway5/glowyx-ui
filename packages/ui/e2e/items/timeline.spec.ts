import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/timeline.fixture");

/** The lines and markers of a timeline, from its own top and left. */
const drawn = (timeline: Locator) =>
  timeline.evaluate((node) => {
    const from = node.getBoundingClientRect();
    const entries = [...node.querySelectorAll<HTMLElement>("[data-slot=timeline-item]")];
    return entries.map((entry) => {
      const item = entry.getBoundingClientRect();
      const marker = entry.querySelector("[data-slot=timeline-marker]")?.getBoundingClientRect();
      const content = entry.querySelector("[data-slot=timeline-content]")?.getBoundingClientRect();
      const line = getComputedStyle(entry, "::after");
      return {
        line:
          line.display === "none"
            ? null
            : {
                top: Number.parseFloat(line.top) + item.top - from.top,
                height: Number.parseFloat(line.height),
              },
        marker: marker
          ? {
              top: marker.top - from.top,
              bottom: marker.bottom - from.top,
              x: marker.x + marker.width / 2 - from.left,
            }
          : null,
        content: content ? content.x + content.width / 2 - from.left : 0,
      };
    });
  });

test("a line goes from each marker to the next, and ends at the last", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const entries = await drawn(page.getByTestId("start"));
  expect(entries).toHaveLength(4);
  for (const [index, entry] of entries.entries()) {
    const next = entries[index + 1];
    if (!next) {
      expect(entry.line).toBeNull();
      continue;
    }
    if (!entry.line || !entry.marker || !next.marker) throw new Error("no line");
    const end = entry.line.top + entry.line.height;
    expect(entry.line.top).toBeGreaterThanOrEqual(entry.marker.bottom);
    expect(entry.line.top - entry.marker.bottom).toBeLessThanOrEqual(8);
    expect(end).toBeLessThanOrEqual(next.marker.top);
    expect(next.marker.top - end).toBeLessThanOrEqual(8);
  }
  expect((await drawn(page.getByTestId("one")))[0]?.line).toBeNull();
});

test("the sides alternate where there is room for it", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const wide = await drawn(page.getByTestId("wide"));
  const sides = wide.map(({ content, marker }) => content > (marker?.x ?? 0));
  expect(sides[0]).not.toBe(sides[1]);
  expect(sides[0]).toBe(sides[2]);
  const narrow = await drawn(page.getByTestId("narrow"));
  expect(narrow.every(({ content, marker }) => content > (marker?.x ?? 0))).toBe(true);
});

test("one that runs across scrolls in its own box, not the page", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page);
  const across = page.getByTestId("across");
  const box = across.locator("xpath=ancestor-or-self::*[@data-slot='timeline-box']");
  expect(await box.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
  expect((await box.boundingBox())?.width).toBeLessThanOrEqual(280);
});
