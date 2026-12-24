import { expect, test } from "@playwright/test";
import { pagesWith } from "../test/pdf.js";
import { fixture } from "./support.js";

const open = fixture("paper");

// Chromium gives the bars of a chart that it cuts another height, and stands them below zero.
test("a chart that meets the end of a page goes to the next one whole", async ({ page }) => {
  await open(page, { host: "body{margin:0}" });
  const pdf = await page.pdf({ format: "A4" });
  // Each colour is on the chart's marks and in its legend.
  const pages = {
    line: pagesWith(pdf, "#a01010"),
    bars: pagesWith(pdf, "#10a010"),
    donut: pagesWith(pdf, "#1010a0"),
  };
  expect(pages).toEqual({ line: [2], bars: [4], donut: [8] });
});

test("a row's label stays on the page of its bar", async ({ page }) => {
  await open(page, { host: "body{margin:0} [data-slot=bar-chart-row-label]{color:#50a010}" });
  const pdf = await page.pdf({ format: "A4" });
  expect(pagesWith(pdf, "#a05010"), "the bar").toEqual([6]);
  expect(pagesWith(pdf, "#50a010"), "its label").toEqual([6]);
});
