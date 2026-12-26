import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

test("keeps the dates whole beside long titles, and lets the dots go", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const title = "What a joiner learns from a stair that somebody else has built, and built well";
  await openPiece(
    page,
    { id: "blog-list", show: "block" },
    {
      props: {
        look: "compact",
        notes: [
          { title, href: "#stair", date: "2026-08-12" },
          { title: "Glue", href: "#glue", date: "2026-05-30" },
        ],
      },
    },
  );
  const lines = await page.locator("section li").evaluateAll((all) =>
    all.map((line) => ({
      date: line.querySelector("time")?.getClientRects().length,
      dots: Math.round(line.querySelector("[aria-hidden]")?.getBoundingClientRect().width ?? -1),
    })),
  );
  expect(lines.map(({ date }) => date)).toEqual([1, 1]);
  expect(lines[0]?.dots).toBeLessThan(12);
  expect(lines[1]?.dots).toBeGreaterThan(60);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
