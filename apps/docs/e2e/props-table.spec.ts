import { expect, type Page, test } from "@playwright/test";
import { componentDocs } from "../src/content/components";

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
          tabStop: box.tabIndex === 0,
          cells: cells.map((cell) => cell.textContent),
          outOfSight: cells
            .filter((cell) => {
              const range = document.createRange();
              range.selectNodeContents(cell);
              const lines = [...range.getClientRects()].filter(({ width }) => width > 0);
              return !lines.length || lines.some((line) => line.left < left || line.right > right);
            })
            .map((cell) => cell.textContent),
        };
      });
    });
}

for (const { slug, props } of componentDocs) {
  test(`${slug}: a phone shows all of every prop, without scrolling sideways`, async ({ page }) => {
    await page.goto(`/docs/components/${slug}/`);
    const whole = props.map(({ component, rows }) => ({
      name: `${component} props`,
      scrolls: false,
      tabStop: false,
      cells: Object.entries(rows).flatMap(([name, row]) => [
        name,
        row.type,
        // The dash is for the eye, the word for a screen reader.
        row.default ?? "–None",
        row.description,
      ]),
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

test("a props table is a Tab stop, with its name, only while it scrolls", async ({ page }) => {
  // The sidebar leaves the table less than its smallest width here.
  await page.setViewportSize({ width: 800, height: 800 });
  await page.goto("/docs/components/button/");
  const box = page.getByRole("group", { name: "Button props" });
  await expect(box).toHaveAttribute("tabindex", "0");
  await box.press("ArrowRight");
  await expect.poll(() => box.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(box).toHaveCount(0);
  await expect(page.getByRole("table", { name: "Button props" }).locator("..")).not.toHaveAttribute(
    "tabindex",
  );
});

test("a keyboard table too wide for a phone with large text scrolls, as a Tab stop with its name", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/docs/components/combobox/");
  const table = page.getByRole("table", { name: "Keys" });
  const box = page.getByRole("group", { name: "Keys" });
  await expect(table).toBeVisible();
  await expect(box).toHaveCount(0);
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  await expect(box).toHaveAttribute("tabindex", "0");
  await box.evaluate((el) => el.scrollTo(el.scrollWidth, 0));
  const action = table.getByRole("columnheader", { name: "Action" });
  await expect(action).toBeInViewport({ ratio: 1 });
});
