import { expect, type Page, test } from "@playwright/test";
import { panelOf } from "../../../scripts/docs/panel/scene";
import { isDrawn } from "../src/content/kinds";
import { items } from "../src/lists/items";

/** The props tables of a page: whether they scroll sideways, and which of their cells aren't all in sight. */
function readTables(page: Page) {
  return page
    .getByRole("region", { name: "Props", exact: true })
    .getByRole("table")
    .evaluateAll(async (tables) => {
      await document.fonts.ready;
      return (tables as HTMLTableElement[]).map((table) => {
        const box = table.parentElement as HTMLElement;
        const { left, right } = box.getBoundingClientRect();
        const cells = [...table.querySelectorAll("tbody :is(th, td)")];
        return {
          name: table.caption?.textContent,
          scrolls: box.scrollWidth > box.clientWidth,
          cells: cells.map((cell) => cell.textContent),
          outOfSight: cells
            .filter((cell) => {
              const range = document.createRange();
              range.selectNodeContents(cell);
              const lines = [...range.getClientRects()].filter(({ width }) => width > 0);
              if (!cell.textContent) return false;
              return !lines.length || lines.some((line) => line.left < left || line.right > right);
            })
            .map((cell) => cell.textContent),
        };
      });
    });
}

for (const item of items.filter(isDrawn)) {
  const { id, props } = item;
  test(`${id}: a phone shows all of every prop, without scrolling sideways`, async ({ page }) => {
    await page.goto(`/docs/components/${id}/`);
    // The words for screen readers alone have no room of their own.
    await page.addStyleTag({ content: "table .sr-only { display: none }" });
    const controls = new Set(panelOf(item)?.controls.map(({ part, prop }) => `${part}.${prop}`));
    const whole = props.map(({ component, rows }) => ({
      name: `${component} props`,
      scrolls: false,
      cells: Object.entries(rows)
        .sort(([, a], [, b]) => Number(b.required ?? 0) - Number(a.required ?? 0))
        .flatMap(([name, row]) => {
          // What stands between backticks is shown as code, without them.
          const words = row.description.replaceAll("`", "");
          return [
            name,
            row.type,
            row.required ? "Required" : (row.default ?? ""),
            controls.has(`${component}.${name}`) ? `${words}Try it: ${name}` : words,
          ];
        }),
      outOfSight: [],
    }));
    for (const text of ["100%", "200%"]) {
      await page.addStyleTag({ content: `html { font-size: ${text} }` });
      for (const width of [320, 360, 390]) {
        await page.setViewportSize({ width, height: 800 });
        expect(await readTables(page), `at ${width}px, with ${text} text`).toEqual(whole);
      }
    }
  });
}

/** A table the way Chromium hands it to a screen reader: the role and the name of each part. */
async function readTree(page: Page, name: string) {
  const client = await page.context().newCDPSession(page);
  const { nodes } = await client.send("Accessibility.getFullAXTree");
  const parts: string[] = [];
  const read = (id: string) => {
    const node = nodes.find(({ nodeId }) => nodeId === id);
    const role = node?.role?.value;
    // The lines a text breaks into change with the width.
    if (!node || role === "InlineTextBox") return;
    if (!node.ignored) parts.push(`${role} ${node.name?.value ?? ""}`.trim());
    for (const child of node.childIds ?? []) read(child);
  };
  const table = nodes.find((node) => node.role?.value === "table" && node.name?.value === name);
  read(table?.nodeId ?? "");
  return parts;
}

test("a phone's props table is the same table to a screen reader", async ({ page }) => {
  await page.goto("/docs/components/button/");
  const wide = await readTree(page, "Button props");
  expect(wide).toEqual(
    expect.arrayContaining(["table Button props", "columnheader Description", "rowheader variant"]),
  );
  await page.setViewportSize({ width: 360, height: 800 });
  expect(await readTree(page, "Button props")).toEqual(wide);
});

for (const width of [320, 640, 800, 1280]) {
  test(`the tables of a page never scroll sideways at ${width}px, so none is a Tab stop`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/docs/components/combobox/");
    for (const text of ["100%", "200%"]) {
      await page.addStyleTag({ content: `html { font-size: ${text} }` });
      const boxes = page.locator("main .props-table");
      await expect(boxes.first()).toBeVisible();
      const read = await boxes.evaluateAll((all) =>
        all.map((box) => ({
          over: box.scrollWidth - box.clientWidth,
          stops: box.querySelectorAll("[tabindex]").length + Number(box.matches("[tabindex]")),
        })),
      );
      expect(read.length).toBeGreaterThan(1);
      expect(read, `with ${text} text`).toEqual(read.map(() => ({ over: 0, stops: 0 })));
    }
  });
}
