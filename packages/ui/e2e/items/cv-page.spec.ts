import { expect, type Page, test } from "@playwright/test";
import { pagesWith } from "../../test/pdf.js";
import { needs } from "./engines.js";
import { openPiece } from "./page.js";

const tag = "@engines";
const open = (page: Page, mode?: "dark") =>
  openPiece(page, { id: "cv-page", show: "block" }, { mode });

const margin = { top: "15mm", right: "15mm", bottom: "15mm", left: "15mm" };

test("prints on two sheets, and no heading stands alone at the end of one", async ({
  page,
  browserName,
}) => {
  needs("sheets of paper", browserName);
  await open(page);
  // Each heading in a colour of its own, and the first words after it in another.
  const count = await page.locator("section").evaluate((section) => {
    const all = [...section.querySelectorAll<HTMLElement>("h2, h3")];
    const texts = [...section.querySelectorAll<HTMLElement>("*")].filter((el) =>
      [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent?.trim()),
    );
    for (const [at, heading] of all.entries()) {
      const next = texts.find(
        (el) =>
          !heading.contains(el) &&
          heading.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING &&
          !el.style.color,
      );
      for (const el of [heading, ...heading.querySelectorAll<HTMLElement>("*")])
        el.style.setProperty("color", `rgb(16, ${at + 1}, 160)`, "important");
      next?.style.setProperty("color", `rgb(16, ${at + 1}, 32)`, "important");
    }
    return all.length;
  });
  expect(count).toBe(10);
  const hex = (part: number) => part.toString(16).padStart(2, "0");
  const ends = new Set<number>();
  for (const format of ["A4", "Letter"]) {
    for (let above = 0; above < 900; above += 100) {
      await page.evaluate((px) => document.body.style.setProperty("padding-top", `${px}px`), above);
      const pdf = await page.pdf({ format, margin });
      for (let at = 1; at <= count; at++) {
        const [heading] = pagesWith(pdf, `#10${hex(at)}a0`);
        expect(heading, `heading ${at}, ${format}, ${above} px`).toBeDefined();
        const [text] = pagesWith(pdf, `#10${hex(at)}20`);
        // The first words after a heading may be coloured as the next heading's.
        if (text) expect(text, `heading ${at}, ${format}, ${above} px`).toBe(heading);
        if (above === 0) ends.add(heading ?? 0);
      }
    }
  }
  expect(Math.max(...ends)).toBeLessThanOrEqual(2);
});

test("prints black on white from a dark page, without the buttons and the edges", {
  tag,
}, async ({ page }) => {
  await open(page, "dark");
  const sheet = page.locator("section [id$=-sheet]");
  await page.emulateMedia({ media: "print" });
  await expect(sheet).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(sheet).toHaveCSS("color", "rgb(0, 0, 0)");
  await expect(sheet).toHaveCSS("padding", "0px");
  await expect(page.getByRole("button", { name: "Save contact" })).toBeHidden();
  await expect(page.getByText("Brought late deliveries", { exact: false })).toHaveCSS(
    "color",
    "rgb(68, 68, 68)",
  );
});

test("has one order of reading at every width, and the posts before the rest", {
  tag,
}, async ({ page }) => {
  for (const width of [1280, 800, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    const heads = await page.getByRole("heading").evaluateAll((all) =>
      all.map((el) => {
        const { left, top } = el.getBoundingClientRect();
        return { left: Math.round(left), top: Math.round(top) };
      }),
    );
    // Down the first column, then down the second one, then the foot.
    const main = heads.slice(1, 6);
    const side = heads.slice(6, -1);
    for (const column of [main, side]) {
      const tops = column.map(({ top }) => top);
      expect(tops, `${width} px`).toEqual([...tops].sort((a, b) => a - b));
    }
    const isBeside = (side[0]?.left ?? 0) > (main[0]?.left ?? 0);
    expect(isBeside, `${width} px`).toBe(width > 390);
    expect(heads.at(-1)?.top).toBeGreaterThan(
      Math.max(...heads.slice(0, -1).map(({ top }) => top)),
    );
  }
});

test("saves the contact as a file", { tag }, async ({ page }) => {
  await open(page);
  const saved = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save contact" }).click();
  // On Linux WebKit writes a space in a file's name as an underscore.
  expect((await saved).suggestedFilename().replace("_", " ")).toBe("Ravi Pallikonda.vcf");
});
