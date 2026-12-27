import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-app-update");

/** A worker that takes a moment to install, takes the page over, and listens or not. */
const worker = (version: number, listens: boolean) => `// Version ${version}
  self.addEventListener("install", (event) => event.waitUntil(new Promise((done) => setTimeout(done, 200))));
  self.addEventListener("activate", (event) => event.waitUntil(clients.claim()));
  ${listens ? 'self.addEventListener("message", ({ data }) => data.type === "SKIP_WAITING" && skipWaiting());' : ""}`;

/** A real server for the page and its worker: browsers ask past a test's routes for a new version. */
async function serve(page: Page) {
  const answers = [
    page.waitForResponse((response) => response.url().endsWith("/Page")),
    page.waitForResponse((response) => response.url().endsWith("/Page.js")),
  ];
  await open(page, "Page");
  const [html = "", script = ""] = await Promise.all(
    answers.map(async (answer) => (await answer).text()),
  );
  const server = { version: 1, listens: true };
  const http = createServer(({ url }, response) => {
    const isPage = url === "/";
    const isScript = url === "/page.js";
    response.setHeader("Content-Type", isPage ? "text/html" : "text/javascript");
    response.setHeader("Cache-Control", "no-store");
    if (isPage) response.end(html.replace(/<script src="[^"]+">/, '<script src="/page.js">'));
    else response.end(isScript ? script : worker(server.version, server.listens));
  });
  await new Promise<void>((done) => http.listen(0, "127.0.0.1", done));
  const address = `http://127.0.0.1:${(http.address() as AddressInfo).port}/`;
  return Object.assign(server, {
    visit: async (visitor: Page) => {
      await visitor.goto(address);
      await visitor.locator("html[data-hydrated]").waitFor({ state: "attached" });
    },
    stop: () => {
      http.closeAllConnections();
      http.close();
    },
  });
}

let server: Awaited<ReturnType<typeof serve>>;
test.beforeEach(async ({ page }) => {
  server = await serve(page);
  await server.visit(page);
  await page.evaluate(async () => {
    const taken = new Promise((done) =>
      navigator.serviceWorker.addEventListener("controllerchange", done, { once: true }),
    );
    await navigator.serviceWorker.register("/worker.js");
    if (!navigator.serviceWorker.controller) await taken;
  });
});
test.afterEach(() => server.stop());

const press = (page: Page, name: string) => page.getByRole("button", { name }).click();
const status = (page: Page) => expect(page.locator("output"));

test("finds a new version, changes to it when it is told to, and tells the other tab @engines", async ({
  page,
  context,
}) => {
  // The first worker of all has just taken the page over.
  await press(page, "Check");
  await expect(page.locator("p")).toHaveText("false");
  await status(page).toHaveText("none");

  const other = await context.newPage();
  await server.visit(other);
  await status(other).toHaveText("none");

  server.version = 2;
  await press(page, "Check");
  await expect(page.locator("p")).toHaveText("true");
  await status(page).toHaveText("ready");
  await status(other).toHaveText("ready");

  await other.evaluate(() => Object.assign(window, { isOld: true }));
  const loaded = page.waitForEvent("load");
  await press(page, "Apply");
  await loaded;
  await status(page).toHaveText("none");
  // The other one keeps its page, and still says that it is old.
  await status(other).toHaveText("ready");
  expect(await other.evaluate(() => "isOld" in window)).toBe(true);
  const alsoLoaded = other.waitForEvent("load");
  await press(other, "Apply");
  await alsoLoaded;
  await status(other).toHaveText("none");
});

test("lets people try again when the worker doesn't listen @engines", async ({ page }) => {
  Object.assign(server, { version: 2, listens: false });
  await press(page, "Check");
  await status(page).toHaveText("ready");
  await press(page, "Apply");
  await status(page).toHaveText("applying");
  await status(page).toHaveText("ready", { timeout: 7000 });
});
