import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("cause-diagram");

/** The boxes of the texts of each group, and those of its name and the problem. */
const drawn = (page: Page) =>
  page.evaluate(() => {
    const boxes = (from: ParentNode, name: string) =>
      [...from.querySelectorAll(`[data-slot=cause-diagram-${name}]`)].map((el) => {
        const { left, right, top, bottom } = el.getBoundingClientRect();
        return { left, right, top, bottom };
      });
    return {
      groups: [...document.querySelectorAll("[data-slot=cause-diagram-group]")].map((group) => [
        ...boxes(group, "line"),
        ...boxes(group, "name"),
      ]),
      problem: boxes(document, "problem"),
      figure: boxes(document, "body"),
    };
  });

for (const dir of ["ltr", "rtl"] as const) {
  test(`texts of two groups never meet, and none leaves the figure, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 760, height: 900 });
    await open(page, "Spine", { dir });
    const { groups, problem, figure } = await drawn(page);
    const [box] = figure;
    const [head] = problem;
    if (!box || !head) throw new Error("Nothing is drawn.");
    for (const [i, group] of groups.entries()) {
      for (const one of group) {
        expect(one.left).toBeGreaterThanOrEqual(box.left - 1);
        expect(one.right).toBeLessThanOrEqual(box.right + 1);
        for (const other of [...groups.slice(i + 1).flat(), head]) {
          const meet =
            one.left < other.right - 1 &&
            other.left < one.right - 1 &&
            one.top < other.bottom - 1 &&
            other.top < one.bottom - 1;
          expect(meet, JSON.stringify([one, other])).toBe(false);
        }
      }
    }
    // The problem stands at the end of the line, whichever way the page reads.
    const others = groups.flat();
    if (dir === "ltr") {
      expect(head.left).toBeGreaterThan(Math.max(...others.map(({ right }) => right)));
    } else {
      expect(head.right).toBeLessThan(Math.min(...others.map(({ left }) => left)));
    }
  });
}

test("a narrow one is a list from top to bottom", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page, "Spine");
  const { groups, problem } = await drawn(page);
  const tops = groups.map((group) => Math.min(...group.map(({ top }) => top)));
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
  expect(problem[0]?.bottom).toBeLessThan(tops[0] ?? 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

for (const scene of ["One", "Nine", "Thirteen"]) {
  test(`every spine leads to the problem: ${scene}`, async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 900 });
    await open(page, scene);
    const { above, problem, trunk } = await page.evaluate(() => {
      const all = (name: string) => [
        ...document.querySelectorAll(`[data-slot=cause-diagram-${name}]`),
      ];
      const boxes = (name: string, drawn = all(name)) =>
        drawn.map((el) => {
          const { left, right, top, bottom } = el.getBoundingClientRect();
          return { left, right, top, bottom };
        });
      return {
        // The spine is the lower edge of the groups above it.
        above: boxes(
          "group",
          all("group").filter((el) => getComputedStyle(el).borderBottomWidth !== "0px"),
        ),
        problem: boxes("problem")[0],
        trunk: boxes("trunk-line")[0],
      };
    });
    if (!problem) throw new Error("Nothing is drawn.");
    const start = scene === "Thirteen";
    const goal = trunk ?? problem;
    const levels = new Map<number, number>();
    for (const { left, right, bottom } of above) {
      const gap = start ? left - goal.right : goal.left - right;
      const level = Math.round(bottom);
      levels.set(level, Math.min(levels.get(level) ?? Number.POSITIVE_INFINITY, gap));
    }
    // One level for each spine: its nearest group touches what it leads to.
    expect(levels.size).toBe({ One: 1, Nine: 2, Thirteen: 3 }[scene]);
    for (const gap of levels.values()) expect(Math.abs(gap)).toBeLessThan(3);
    const [first] = above;
    if (trunk) expect(Math.abs(trunk.top - (first?.bottom ?? 0))).toBeLessThan(4);
    else {
      expect(first?.bottom).toBeGreaterThan(problem.top + 8);
      expect(first?.bottom).toBeLessThan(problem.bottom - 8);
    }
  });
}
