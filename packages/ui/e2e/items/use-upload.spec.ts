import { utimes, writeFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-upload");

test("a chosen file goes in pieces, one of them twice, and is put together @engines", async ({
  page,
}) => {
  const got: string[] = [];
  let refused = false;
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const fail = path.endsWith("/1") && !refused;
    if (fail) refused = true;
    got.push(`${request.method()} ${path}${fail ? " refused" : ""}`);
    await route.fulfill({ status: fail ? 202 : 200 });
  });
  await open(page, "Film");
  await page.getByLabel("Film").setInputFiles({
    name: "film.mp4",
    mimeType: "video/mp4",
    buffer: Buffer.alloc(250_000),
  });
  await expect(page.getByRole("paragraph")).toHaveText("success 100", { timeout: 15_000 });
  expect(got.filter((line) => line.startsWith("PUT")).sort()).toEqual([
    "PUT /api/u1/0",
    "PUT /api/u1/1",
    "PUT /api/u1/1 refused",
    "PUT /api/u1/2",
  ]);
  expect(got.at(-1)).toBe("POST /api/u1");
});

/** A server that opens an upload for each new file, and does with a piece what the test says. */
async function takes(page: Page, answer: (index: number) => Promise<number>) {
  const got: string[] = [];
  let opened = 0;
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/api/open") {
      const { id } = route.request().postDataJSON() as { id?: string };
      got.push(`open ${id ?? "anew"}`);
      if (!id) opened += 1;
      return route.fulfill({ json: { id: id ?? `u${opened}` } });
    }
    got.push(path.replace("/api/", ""));
    const status = path.endsWith("/end") ? 200 : await answer(Number(path.split("/").pop()));
    await route.fulfill({ status }).catch(() => {});
  });
  return got;
}

test("goes on with the same file after a new load, and begins anew with a changed one @engines", async ({
  page,
}, info) => {
  let cut = true;
  // The third piece never gets an answer, until the page has been loaded anew.
  const got = await takes(page, (index) =>
    cut && index === 2 ? new Promise(() => {}) : Promise.resolve(200),
  );
  const film = info.outputPath("film.mp4");
  await writeFile(film, Buffer.alloc(4000, "a"));
  // Half past a second: WebKit gives whole ones, and at a full one it wavers.
  await utimes(film, 1_900_000_000.5, 1_900_000_000.5);
  await open(page, "Kept");
  await page.getByLabel("Film").setInputFiles(film);
  await expect.poll(() => got).toEqual(["open anew", "u1/0", "u1/1", "u1/2"]);

  // What is stored waits for a moment, and a page that is left writes after the next one has come.
  await expect.poll(() => page.evaluate(() => localStorage.getItem("films"))).toContain('"1"');

  cut = false;
  await open(page, "Kept");
  await page.getByLabel("Film").setInputFiles(film);
  await expect(page.getByRole("paragraph")).toHaveText("success");
  expect(got.slice(4)).toEqual(["open u1", "u1/2", "u1/3", "u1/end"]);

  // As long as before, but written later.
  await writeFile(film, Buffer.alloc(4000, "b"));
  await utimes(film, 1_900_000_060.5, 1_900_000_060.5);
  got.length = 0;
  await page.getByLabel("Film").setInputFiles(film);
  await expect(page.getByRole("paragraph")).toHaveText(["success", "success"]);
  expect(got).toEqual(["open anew", "u2/0", "u2/1", "u2/2", "u2/3", "u2/end"]);
});

test("stops at a refusal and goes on when told @engines", async ({ page }) => {
  // Not a 413, of which the console would tell.
  let full = true;
  const got = await takes(page, async (index) => (full && index === 1 ? 202 : 200));
  await open(page, "Kept");
  await page.getByLabel("Film").setInputFiles({
    name: "film.mp4",
    mimeType: "video/mp4",
    buffer: Buffer.alloc(3000),
  });
  await expect(page.getByRole("paragraph")).toHaveText("error refused with 202");
  expect(got).toEqual(["open anew", "u1/0", "u1/1"]);
  full = false;
  await page.getByRole("button", { name: "Go on" }).click();
  await expect(page.getByRole("paragraph")).toHaveText("success");
  expect(got.slice(3)).toEqual(["open u1", "u1/1", "u1/2", "u1/end"]);
});

test("waits without a network, and goes on when it is back @engines", async ({ page, context }) => {
  const got = await takes(page, async (index) => {
    if (index === 1) await context.setOffline(true);
    return 200;
  });
  await open(page, "Kept");
  await page.getByLabel("Film").setInputFiles({
    name: "film.mp4",
    mimeType: "video/mp4",
    buffer: Buffer.alloc(3000),
  });
  await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false);
  await page.waitForTimeout(300);
  await expect(page.getByRole("paragraph")).toHaveText("loading");
  expect(got).toEqual(["open anew", "u1/0", "u1/1"]);
  await context.setOffline(false);
  await expect(page.getByRole("paragraph")).toHaveText("success");
  expect(got).toEqual(["open anew", "u1/0", "u1/1", "u1/2", "u1/end"]);
});
