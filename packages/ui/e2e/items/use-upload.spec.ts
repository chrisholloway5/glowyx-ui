import { expect, test } from "@playwright/test";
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
