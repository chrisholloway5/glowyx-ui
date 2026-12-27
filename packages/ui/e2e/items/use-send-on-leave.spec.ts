import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { expect, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-send-on-leave");

// The page comes from no real server, so Chromium would not let it reach one on this computer.
// The others don't know the switch, and WebKit on Linux doesn't start with it.
test.use({
  launchOptions: [
    async ({ browserName }, use) => {
      const args = ["--disable-features=LocalNetworkAccessChecks"];
      await use(browserName === "chromium" ? { args } : {});
    },
    { scope: "worker" },
  ],
});

/** A real server: what a page sends while it closes passes Playwright's own routes by. */
async function listen() {
  const sent: string[] = [];
  const server = createServer((request, response) => {
    let body = "";
    request.on("data", (part) => {
      body += part;
    });
    request.on("end", () => {
      sent.push(`${request.method} ${body}`);
      response.writeHead(204, { "access-control-allow-origin": "*" }).end();
    });
  });
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const { port } = server.address() as AddressInfo;
  return { sent, server, address: `http://127.0.0.1:${port}/leave` };
}

test("leaving the page sends the words, once @engines", async ({ page }) => {
  const { sent, server, address } = await listen();
  await page.addInitScript((value) => {
    (globalThis as { leaveAddress?: string }).leaveAddress = value;
  }, address);
  await page.route("**/elsewhere", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Elsewhere</title><p>Gone</p>",
    }),
  );
  await open(page, "Note");
  await page.getByLabel("Note").fill("See you Monday");
  await page.goto("http://127.0.0.1:4320/elsewhere");
  await expect.poll(() => sent).toEqual(["POST See you Monday"]);
  server.close();
});
