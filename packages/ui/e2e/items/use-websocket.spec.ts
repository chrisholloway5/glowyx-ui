import { createHash } from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo, Socket } from "node:net";
import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-websocket");

/** A frame of a server: its kind, and up to 125 bytes. */
const frame = (kind: number, body: Buffer) =>
  Buffer.concat([Buffer.from([0x80 | kind, body.length]), body]);

/** As much of a real server as the tests need. It answers each text, and refuses when it is told to. */
async function serve() {
  const sockets = new Set<Socket>();
  const heard: string[] = [];
  let refuses = false;
  const server = createServer();
  server.on("upgrade", (request, socket: Socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
    socket.on("error", () => {});
    if (refuses) return socket.end("HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n");
    const key = `${request.headers["sec-websocket-key"]}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`;
    socket.write(
      "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n" +
        `Sec-WebSocket-Protocol: ${request.headers["sec-websocket-protocol"]}\r\n` +
        `Sec-WebSocket-Accept: ${createHash("sha1").update(key).digest("base64")}\r\n\r\n`,
    );
    socket.on("data", (data: Buffer) => {
      for (let at = 0; at < data.length; ) {
        const length = (data[at + 1] as number) & 0x7f;
        const mask = data.subarray(at + 2, at + 6);
        const body = Buffer.from(
          data.subarray(at + 6, at + 6 + length).map((byte, i) => byte ^ (mask[i % 4] as number)),
        );
        if (((data[at] as number) & 0xf) === 1) {
          heard.push(String(body));
          socket.write(frame(1, Buffer.from(`Answer to ${body}`)));
        }
        at += 6 + length;
      }
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  return {
    heard,
    address: `ws://127.0.0.1:${(server.address() as AddressInfo).port}/`,
    refuse: (next: boolean) => {
      refuses = next;
    },
    /** The line is dead, without a word. */
    cut: () => {
      for (const socket of sockets) socket.destroy();
    },
    /** A goodbye with a code. */
    end: (code: number) => {
      for (const socket of sockets) socket.end(frame(8, Buffer.from([code >> 8, code & 0xff])));
    },
    stop: () => {
      for (const socket of sockets) socket.destroy();
      server.close();
    },
  };
}

let server: Awaited<ReturnType<typeof serve>>;
test.beforeEach(async ({ context, browserName }) => {
  server = await serve();
  // Chromium asks people before a page of elsewhere may reach this computer, and takes the page for one.
  if (browserName === "chromium") await context.grantPermissions(["local-network-access"]);
});
test.afterEach(() => server.stop());

async function start(page: Page, address: string) {
  await open(page, "Page");
  await page.evaluate((to) => history.replaceState(null, "", `#${to}`), address);
  // The browser writes of each cut into the console, and should.
  page.removeAllListeners("console");
  page.removeAllListeners("pageerror");
  return {
    press: (name: string) => page.getByRole("button", { name, exact: true }).click(),
    status: expect(page.locator("output")),
    lines: expect(page.locator("li")),
  };
}

// The unit tests answer for a server, and say themselves with which code a line is cut.
test("speaks with a server, comes back after a cut and stays away after a no @engines", async ({
  page,
}) => {
  const { press, status, lines } = await start(page, server.address);
  await status.toHaveText("idle");
  await press("Connect");
  await status.toHaveText("open");
  await press("Ask");
  const first = ["open", "Answer to I am Ada", "Answer to a question"];
  await lines.toHaveText(first);

  // It refuses for a while, which a browser can't tell from a dead line.
  server.refuse(true);
  server.cut();
  await expect(page.locator("output")).toHaveText(/waiting|reconnecting/);
  await press("Ask");
  await expect(page.getByText("closed with 1006").nth(1)).toBeVisible();
  server.refuse(false);
  await status.toHaveText("open");
  // What was kept goes after what onOpen says.
  await expect
    .poll(() => server.heard)
    .toEqual(["I am Ada", "a question", "I am Ada", "a question"]);
  await expect(page.getByText("open again")).toHaveCount(1);

  server.end(4001);
  await status.toHaveText("closed");
  await expect(page.getByText("closed with 4001")).toBeVisible();
  await page.waitForTimeout(600);
  await status.toHaveText("closed");
  await press("Again");
  await status.toHaveText("open");
});

test("gives up at once for what is no address @engines", async ({ page }) => {
  const { press, status, lines } = await start(page, "ftp://127.0.0.1/");
  const error = page.waitForEvent("pageerror");
  await press("Connect");
  await status.toHaveText("closed");
  // In the browser's own words.
  expect(String(await error)).not.toBe("");
  await lines.toHaveCount(0);
});
