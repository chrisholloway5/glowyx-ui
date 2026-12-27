import { expect, test } from "@playwright/test";
import { test as withClipboard } from "../../../packages/ui/e2e/clipboard.js";
import { variables } from "../src/generated/variables";
import { counts } from "../src/lists/counts";
import { variableGroups } from "../src/lists/groups";
import { countOf, findVariables } from "../src/site/variables/rows";
import { axeProblems } from "./axe-problems";

test("every group of variables has its page, with a row for each", async ({ page }) => {
  await page.goto("/docs/variables/");
  await expect(page.getByRole("main")).toContainText(
    `${counts.variables.toLocaleString("en-US")} CSS variables`,
  );
  for (const [id, { title, count }] of Object.entries(variableGroups)) {
    await page.goto(`/docs/variables/${id}/`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(page.getByRole("main").getByRole("rowheader")).toHaveCount(count);
  }
});

test("a colour on the page of all leads to its row", async ({ page }) => {
  await page.goto("/docs/variables/");
  await page.getByRole("link", { name: "ring", exact: true }).click();
  await expect(page).toHaveURL(/\/docs\/variables\/colors\/#ring$/);
  await expect(page.locator("#ring")).toBeInViewport();
});

test("the list of components leads to the variables of each, and old addresses of theirs do too", async ({
  page,
}) => {
  await page.goto("/docs/variables/components/");
  const families = variables.filter(({ id }) => id.startsWith("components-"));
  for (const { id, parts } of families) {
    await expect(
      page.locator(`section[aria-labelledby="${id}"]`).getByRole("listitem"),
    ).toHaveCount(parts.length);
  }
  const [part] = families[0]?.parts ?? [];
  await page.getByRole("main").getByRole("link", { name: part?.title, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/docs/variables/${families[0]?.id}/#${part?.id}$`));
  await expect(page.locator(`[id="${part?.id}"]`)).toBeInViewport();

  // Once they all stood on this page.
  const last = families.at(-1);
  const [name] = last?.parts.at(-1)?.rows.at(-1) ?? [];
  await page.goto(`/docs/variables/components/#${name}`);
  await expect(page).toHaveURL(new RegExp(`/docs/variables/${last?.id}/#${name}$`));
  await expect(page.locator(`[id="${name}"]`)).toBeInViewport();
});

test("a word finds variables of every group, and stays in the address", async ({ page }) => {
  // What is typed before the script is there would reach nothing.
  await page.goto("/docs/variables/charts/", { waitUntil: "networkidle" });
  const field = page.getByRole("searchbox", { name: "Find a variable" });
  await field.fill("--radius");
  const found = findVariables(variables, "--radius");
  expect(found.length).toBeGreaterThan(1);
  const count = found.reduce((sum, group) => sum + countOf(group), 0);
  const rows = page.getByRole("main").getByRole("rowheader");
  await expect(rows).toHaveCount(count);
  await expect(rows.getByText("--radius", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\?q=--radius$/);
  await page.reload();
  await expect(rows).toHaveCount(count);
  await field.fill("");
  await expect(rows).toHaveCount(variableGroups.charts?.count ?? 0);
});

test("on a phone, what a word finds is in sight below it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/docs/variables/");
  await page.getByRole("searchbox", { name: "Find a variable" }).fill("--radius");
  await expect(page.getByRole("main").getByRole("rowheader").first()).toBeInViewport();
});

withClipboard("a click on a name copies it", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/docs/variables/colors/");
  await page.getByRole("button", { name: "Copy --muted", exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("var(--muted)");
});

for (const path of ["", "colors/", "text/", "components/", "components-forms/"]) {
  test(`/docs/variables/${path} fits a phone, and has nothing in the way of anybody`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(`/docs/variables/${path}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    expect(await axeProblems(page)).toEqual([]);
  });
}
