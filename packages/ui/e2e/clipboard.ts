import { createServer } from "node:net";
import { test as base } from "@playwright/test";

/**
 * A machine has one clipboard, and every worker of every run can write to it: on Linux, Playwright's
 * browsers all share one. A test that puts something there and reads it back uses this `test`, so
 * that no other such test runs at the same moment. The lock is a port that only one can listen on.
 * The system takes it back when a worker dies, so nothing is left behind that somebody waits for.
 */
/** Waits for the lock, and gives what lets go of it. Another port is only for the lock's own test. */
export async function takeClipboard(port = 29_537): Promise<() => Promise<void>> {
  for (;;) {
    const server = createServer();
    const taken = await new Promise<boolean>((resolve, reject) => {
      server.once("error", (error: NodeJS.ErrnoException) =>
        error.code === "EADDRINUSE" ? resolve(false) : reject(error),
      );
      server.listen({ port, host: "127.0.0.1", exclusive: true }, () => resolve(true));
    });
    if (taken) return () => new Promise<void>((resolve) => server.close(() => resolve()));
    await new Promise((resolve) => setTimeout(resolve, 20 + Math.random() * 80));
  }
}

export const test = base.extend<{ oneClipboard: undefined }>({
  oneClipboard: [
    async ({ browserName: _ }, use) => {
      const release = await takeClipboard();
      await use(undefined);
      await release();
    },
    // A limit of its own: the wait for others isn't part of the test's time.
    { auto: true, timeout: 600_000 },
  ],
});
