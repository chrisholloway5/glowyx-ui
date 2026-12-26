import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/arc-diagram.fixture");

const chart = (page: Page, name: string) => page.getByRole("figure", { name });
const boxes = (page: Page, name: string, slot: string) =>
  chart(page, name)
    .locator(`[data-slot="arc-diagram-${slot}"]`)
    .evaluateAll((all) =>
      all.flatMap((el) => {
        const { left, right, top, bottom, width, height } = el.getBoundingClientRect();
        return getComputedStyle(el).opacity === "0"
          ? []
          : [{ left, right, top, bottom, width, height }];
      }),
    );
const one = async (page: Page, name: string, slot: string) => {
  const box = (await boxes(page, name, slot))[0];
  if (!box) throw new Error(`${slot} has no box.`);
  return box;
};

test("the names never lie over each other, and stay in the chart", async ({ page }) => {
  await open(page);
  for (const name of [
    "Turning 280",
    "Turning 390",
    "Turning 560",
    "Turning 900",
    "Lying 280",
    "Lying 390",
  ]) {
    const plot = await one(page, name, "plot");
    const names = await boxes(page, name, "name");
    expect(names.length, name).toBeGreaterThan(1);
    names.forEach((a, i) => {
      expect(a.left, name).toBeGreaterThanOrEqual(plot.left - 0.5);
      expect(a.right, name).toBeLessThanOrEqual(plot.right + 0.5);
      expect(a.bottom, name).toBeLessThanOrEqual(plot.bottom + 0.5);
      for (const b of names.slice(i + 1)) {
        const apart =
          a.right <= b.left + 0.5 ||
          b.right <= a.left + 0.5 ||
          a.bottom <= b.top + 0.5 ||
          b.bottom <= a.top + 0.5;
        expect(apart, name).toBe(true);
      }
    });
  }
  // Below each other they all have room.
  expect(await boxes(page, "Turning 280", "name")).toHaveLength(12);
});

test("each arc ends at its names, and none grows out of the room for them", async ({ page }) => {
  await open(page);
  for (const name of ["Turning 280", "Turning 900", "Lying 280"]) {
    const room = await one(page, name, "arcs");
    const arcs = await boxes(page, name, "arc");
    expect(arcs).toHaveLength(20);
    const down = name === "Turning 280";
    for (const arc of arcs) {
      // They all stand on the row's line.
      if (down) expect(Math.abs(arc.left - room.left)).toBeLessThan(1);
      else expect(Math.abs(arc.bottom - room.bottom)).toBeLessThan(1);
      expect(arc.top).toBeGreaterThanOrEqual(room.top - 0.5);
      expect(arc.right).toBeLessThanOrEqual(room.right + 0.5);
    }
    // The first is the widest one: from the first name to the last.
    const dots = await boxes(page, name, "dot");
    const middle = (dot: (typeof dots)[number] | undefined) =>
      dot ? (down ? (dot.top + dot.bottom) / 2 : (dot.left + dot.right) / 2) : 0;
    const wide = arcs[0];
    expect(Math.abs((down ? wide?.top : wide?.left) ?? 0) - middle(dots[0])).toBeLessThan(1);
    expect(Math.abs(((down ? wide?.bottom : wide?.right) ?? 0) - middle(dots[11]))).toBeLessThan(1);
  }
});

test("the pointer and the arrow keys go along the row as it lies", async ({ page }) => {
  await open(page);
  for (const name of ["Turning 280", "Turning 900"]) {
    const figure = chart(page, name);
    await figure.scrollIntoViewIfNeeded();
    const dot = (await boxes(page, name, "dot"))[2];
    if (!dot) throw new Error("There is no third dot.");
    await page.mouse.move((dot.left + dot.right) / 2, (dot.top + dot.bottom) / 2);
    await expect(figure.locator('[data-slot="chart-tooltip-title"]:visible')).toHaveText("Celia");
    const slider = figure.getByRole("slider");
    await slider.focus();
    await page.keyboard.press("Home");
    await page.keyboard.press(name === "Turning 280" ? "ArrowDown" : "ArrowRight");
    await expect(slider).toHaveAttribute("aria-valuetext", /^Department of transport/);
    await page.keyboard.press("Escape");
  }
});
