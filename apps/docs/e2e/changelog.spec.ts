import { expect, type Page, test } from "@playwright/test";
import { NARROW, pageProblems } from "../../../scripts/docs/check-page";
import { CHANGELOG, FEED, releases } from "../src/content/changelog";
import { axeProblems } from "./axe-problems";

const [newest] = releases();
if (!newest) throw new Error("No version is out");
/** The one with groups that are folded. */
const LONG = "/changelog/0-2-0/";

for (const path of new Set([CHANGELOG, newest.path, LONG])) {
  test(`${path} fits a phone, says nothing in the console and has nothing that axe finds`, async ({
    page,
  }) => {
    expect(await pageProblems(page, { path })).toEqual([]);
    await expect.poll(() => axeProblems(page)).toEqual([]);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.evaluate(() => localStorage.setItem("glowyx-theme", "dark"));
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect.poll(() => axeProblems(page)).toEqual([]);
  });
}

test("the sidebar leads to the changelog, and from there to a version and the one after it", async ({
  page,
}) => {
  // The link is far down the sidebar, which must stay there when the page's script arrives.
  await page.goto("/docs/getting-started/");
  const docs = page.getByRole("navigation", { name: "Docs" });
  await docs.getByRole("link", { name: "Changelog" }).click();
  await expect(page).toHaveURL(new RegExp(`${CHANGELOG}$`));
  await expect(page.locator("main h2").first()).toHaveText(newest.version);
  await page.getByRole("link", { name: "All of 0.1.0" }).click();
  await expect(page.locator("main h1")).toHaveText("Version 0.1.0");
  await expect(docs.getByRole("link", { name: "Changelog" })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await page.getByRole("link", { name: "Next Version 0.2.0" }).click();
  await expect(page.locator("main h1")).toHaveText("Version 0.2.0");
});

test("a group of a long version opens with the keyboard", async ({ page }) => {
  await page.goto(LONG);
  const group = page.locator("details", { has: page.getByRole("heading", { name: "Charts" }) });
  const change = group.getByText("Heatmap", { exact: true });
  await expect(change).toBeHidden();
  await group.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(change).toBeVisible();
});

/** What the browser itself makes of a file, as a reader of feeds would. */
const parsed = (page: Page, text: string) =>
  page.evaluate((xml) => {
    const feed = new DOMParser().parseFromString(xml, "application/xml");
    return {
      broken: feed.querySelector("parsererror")?.textContent ?? null,
      entries: [...feed.querySelectorAll("entry")].map((entry) => {
        const html = entry.querySelector("content")?.textContent ?? "";
        const inside = new DOMParser().parseFromString(html, "text/html").body;
        return {
          title: entry.querySelector("title")?.textContent,
          address: entry.querySelector("link")?.getAttribute("href"),
          words: inside.textContent.length,
        };
      }),
    };
  }, text);

test("the front page names a feed with every version, which a program can read", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const link = page.locator('head link[rel="alternate"][type="application/atom+xml"]');
  expect(new URL((await link.getAttribute("href")) ?? "").pathname).toBe(FEED);
  const { broken, entries } = await parsed(page, await (await request.get(FEED)).text());
  expect(broken).toBeNull();
  expect(entries.map(({ title }) => title)).toEqual(
    releases().map(({ version }) => `Glowyx UI ${version}`),
  );
  for (const { address, words } of entries) {
    expect(words).toBeGreaterThan(40);
    const answer = await request.get(new URL(address ?? "").pathname);
    expect(answer.status(), address ?? "").toBe(200);
  }
});

test("search leads to a version by its number", async ({ page }) => {
  await page.setViewportSize({ width: NARROW, height: 800 });
  await page.goto("/", { waitUntil: "networkidle" });
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox").fill(newest.version);
  await expect(page.getByRole("option", { name: `Version ${newest.version}` })).toBeVisible();
});
