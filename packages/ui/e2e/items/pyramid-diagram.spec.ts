import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/pyramid-diagram.fixture");
const diagram = (page: Page, label: string) => page.getByRole("figure", { name: label });
const boxes = (page: Page, label: string, slot: string) =>
  diagram(page, label)
    .locator(`[data-slot="pyramid-diagram-${slot}"]`)
    .evaluateAll((all) =>
      all.flatMap((el) => {
        const { left, right, top, bottom, width } = el.getBoundingClientRect();
        return width > 0 ? [{ left, right, top, bottom }] : [];
      }),
    );

for (const label of ["Crowded", "Down", "To press"]) {
  test(`the names of "${label}" stand in order and clear of each other`, async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 1600 });
    await open(page);
    const names = await boxes(page, label, "label");
    const figure = await diagram(page, label).boundingBox();
    expect(names.length).toBeGreaterThan(3);
    names.forEach((name, i) => {
      expect(name.right).toBeLessThanOrEqual((figure?.x ?? 0) + (figure?.width ?? 0) + 0.5);
      if (i > 0) expect(name.top).toBeGreaterThanOrEqual((names[i - 1]?.bottom ?? 0) - 0.5);
    });
    expect(await boxes(page, label, "mark")).toHaveLength(0);
  });
}

test("a name on a layer stands inside it", async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 1600 });
  await open(page);
  const [, , projects, tasks] = await boxes(page, "To press", "label");
  const layers = await boxes(page, "To press", "layer");
  for (const [name, layer] of [
    [projects, layers[2]],
    [tasks, layers[3]],
  ]) {
    expect(name?.top).toBeGreaterThanOrEqual(layer?.top ?? 0);
    expect(name?.bottom).toBeLessThanOrEqual(layer?.bottom ?? 0);
    expect(name?.left).toBeGreaterThan(layer?.left ?? 0);
    expect(name?.right).toBeLessThan(layer?.right ?? 0);
  }
  const names = diagram(page, "To press").getByRole("button");
  // In a list Firefox and Safari give the side by its name.
  await expect(names.nth(0)).toHaveCSS("text-align", /^(start|left)$/);
  await expect(names.nth(3)).toHaveCSS("text-align", "center");
  // A press beside the name, on the layer.
  await page.mouse.click((layers[3]?.left ?? 0) + 24, (layers[3]?.bottom ?? 0) - 6);
  const button = diagram(page, "To press").getByRole("button", { name: "Tasks" });
  await expect(button).toHaveAttribute("aria-pressed", "true");
});

test("a narrow diagram has a numbered list below it", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 1600 });
  await open(page);
  const plot = (await boxes(page, "Crowded", "plot"))[0];
  const names = await boxes(page, "Crowded", "label");
  expect(names).toHaveLength(4);
  for (const name of names) expect(name.top).toBeGreaterThanOrEqual(plot?.bottom ?? 0);
  const marks = await boxes(page, "Crowded", "mark");
  expect(marks).toHaveLength(4);
  marks.slice(1).forEach((mark, i) => {
    expect(mark.top).toBeGreaterThanOrEqual((marks[i]?.bottom ?? 0) - 4);
  });
});
