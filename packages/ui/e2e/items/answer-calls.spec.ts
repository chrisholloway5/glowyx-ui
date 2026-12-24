import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

const source = join(import.meta.dirname, "..", "..", "src", "lib", "answer-calls.ts");

// jsdom has no workers: only a browser says whether the scope is known and what can't be copied.
test("answers a page from a real worker", { tag: "@engines" }, async ({ page }) => {
  const script = `${stripTypeScriptTypes(readFileSync(source, "utf8"))}
    answerCalls((input, { progress }) => {
      progress(1);
      if (input === "fail") throw new RangeError("too far");
      if (input === "function") return () => 1;
      return new Uint8Array([1, 2, 3]);
    }, { transfer: (output) => (output.buffer ? [output.buffer] : []) });`;
  // Browsers start no worker for a page without an address.
  await page.route("http://glowyx.test/**", (route) =>
    route.request().url().endsWith(".js")
      ? route.fulfill({ contentType: "text/javascript", body: script })
      : route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Page</title>" }),
  );
  await page.goto("http://glowyx.test/");
  const replies = await page.evaluate(
    () =>
      new Promise<unknown[]>((resolve, reject) => {
        const worker = new Worker("/sum.js", { type: "module" });
        const heard: unknown[] = [];
        worker.onerror = (event) => reject(new Error(event.message));
        worker.onmessage = ({ data }) => {
          const { id, value, output, error } = data;
          heard.push([id, value ?? error?.name ?? [...output]]);
          if (heard.length === 6) resolve(heard);
        };
        for (const [id, input] of ["sum", "fail", "function"].entries()) {
          worker.postMessage({ glowyx: "call", id, input });
        }
      }),
  );
  expect(replies).toEqual([
    [0, 1],
    [0, [1, 2, 3]],
    [1, 1],
    [1, "RangeError"],
    [2, 1],
    [2, "DataCloneError"],
  ]);
});
