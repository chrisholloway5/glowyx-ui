// @vitest-environment node
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, it } from "vitest";
import { answerProblems } from "./try.ts";

const answers: Record<string, string> = {
  "/": "<h1>Shop</h1>",
  "/prices": "<p>No heading</p>",
  "/open": "<h1>For any frame</h1>",
  "/sitemap.xml": "<loc>https://example.com/</loc>",
  "/robots.txt": "Sitemap: https://example.com/sitemap.xml",
};
const server = createServer((request, response) => {
  const text = answers[request.url ?? ""];
  response.statusCode = text ? 200 : 404;
  if (request.url !== "/open") {
    response.setHeader("Content-Security-Policy", "frame-ancestors 'self'");
  }
  response.end(text ?? "<h1>Not here</h1>");
});
let base = "";
beforeAll(async () => {
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => {
  server.close();
});

it("finds nothing wrong with a site whose pages are all there", async () => {
  expect(await answerProblems(base, [{ path: "/" }, { path: "/404" }])).toEqual([]);
});

it("names each page that doesn't answer, or answers with nothing on it", async () => {
  const pages = [{ path: "/" }, { path: "/prices" }, { path: "/blog" }];
  expect(await answerProblems(base, pages)).toEqual(["/prices has no <h1", "/blog answers 404"]);
});

it("names a page that another site may show in a frame", async () => {
  expect(await answerProblems(base, [{ path: "/open" }])).toEqual([
    "/open may stand in a frame of another site",
  ]);
});
