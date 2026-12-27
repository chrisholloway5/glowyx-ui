import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("conversation-marker");

test("a sticky day stays at the top until the next one pushes it away @engines", async ({
  page,
}) => {
  const chat = await open(page, "Days");
  const tops = () =>
    chat.evaluate((el) =>
      [...el.querySelectorAll("[data-slot=conversation-marker]")].map((marker) =>
        Math.round(marker.getBoundingClientRect().top - el.getBoundingClientRect().top),
      ),
    );
  const [, second = 0] = await tops();
  await chat.evaluate((el) => el.scrollTo(0, 150));
  expect((await tops())[0]).toBe(0);
  // Ten pixels before the second is at the top, the first has been pushed out by most of its height.
  await chat.evaluate((el, to) => el.scrollTo(0, to), second - 10);
  const [first = 0, next] = await tops();
  expect(next).toBe(10);
  expect(first).toBeLessThan(0);
  await chat.evaluate((el, to) => el.scrollTo(0, to), second + 100);
  expect((await tops())[1]).toBe(0);
});

test("long words wrap, with the lines beside their first row", async ({ page }) => {
  const root = await open(page, "Long");
  const box = await root.evaluate((el) => {
    const rect = (slot: string) =>
      [...el.querySelectorAll(`[data-slot=conversation-marker-${slot}]`)].map((part) =>
        part.getBoundingClientRect().toJSON(),
      );
    return {
      lines: rect("line"),
      text: rect("text")[0],
      action: rect("action")[0],
      el: el.scrollWidth,
    };
  });
  expect(box.el).toBe(288);
  expect(box.text.height).toBeGreaterThan(24);
  expect(box.lines).toHaveLength(2);
  for (const line of box.lines) {
    expect(line.width).toBeGreaterThanOrEqual(16);
    expect(Math.abs(line.top - box.text.top)).toBeLessThanOrEqual(2);
    expect(line.height).toBe(16);
  }
  expect(box.action.height).toBe(24);
});

test("words that wrap fill the room, so that the lines don't stand far away from them", async ({
  page,
}) => {
  const root = await open(page, "Handoff");
  const free = await root.evaluate((el) => {
    // For a fair last row WebKit takes one word more out of the first, which has the room all the same.
    for (const part of el.querySelectorAll<HTMLElement>("*")) part.style.textWrapStyle = "auto";
    const [before, after] = [...el.querySelectorAll("[data-slot=conversation-marker-line]")].map(
      (line) => line.getBoundingClientRect(),
    );
    const words = document.createRange();
    words.selectNodeContents(
      el.querySelector("[data-slot=conversation-marker-text]") as HTMLElement,
    );
    const rows = [...words.getClientRects()].map(({ width }) => width);
    return {
      rows: rows.length,
      room: (after?.left ?? 0) - (before?.right ?? 0) - Math.max(...rows),
    };
  });
  expect(free.rows).toBeGreaterThan(1);
  // 12 on each side, and what a word leaves over.
  expect(free.room).toBeLessThan(90);
});

test.describe("in Tokyo", () => {
  test.use({ timezoneId: "Asia/Tokyo", locale: "de-DE" });

  test("takes a server's date over without a mismatch, then says the reader's day", async ({
    page,
  }) => {
    await page.clock.setFixedTime("2026-12-24T03:00:00Z");
    const marker = await open(page, "LateYesterday", { hydrate: "never" });
    await expect(marker).toHaveText("December 23, 2026");
    await expect(await open(page, "LateYesterday")).toHaveText("Heute");
  });
});
