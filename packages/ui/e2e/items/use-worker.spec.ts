import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const source = join(import.meta.dirname, "..", "..", "src", "lib", "answer-calls.ts");
const worker = `${stripTypeScriptTypes(readFileSync(source, "utf8"))}
answerCalls((input, { progress }) => {
  if (input === "for ever") {
    progress(0.5);
    for (;;);
  }
  if (input === "crash") {
    setTimeout(() => { throw new RangeError("gone"); });
    return new Promise(() => {});
  }
  return input instanceof ArrayBuffer ? input.byteLength : 42;
});`;

const { open } = itemPage("use-worker");

async function start(page: Page) {
  await page.route("**/sum.js", (route) =>
    route.fulfill({ contentType: "text/javascript", body: worker }),
  );
  await page.route("**/missing.js", (route) =>
    route.fulfill({ status: 404, contentType: "text/html", body: "<p>Not here</p>" }),
  );
  await open(page, "Page");
  return {
    press: (name: string) => page.getByRole("button", { name, exact: true }).click(),
    said: expect(page.locator("li")),
    state: expect(page.locator("output")),
  };
}

// jsdom has no workers, so its tests answer for one.
test("runs in a real worker, and ends one in a loop @engines", async ({ page }) => {
  const { press, said, state } = await start(page);
  await press("Sum");
  await said.toHaveText(["42"]);
  await press("For ever");
  await state.toHaveText("working 0.5");
  // The second run ends the first, which can't be asked to stop.
  await press("Sum");
  await said.toHaveText(["42", /^cancelled: AbortError/, "42"]);
  await press("For ever");
  await state.toHaveText("working 0.5");
  await press("Cancel");
  await state.toHaveText("idle");
  await said.toHaveCount(4);
  await press("A buffer");
  await said.toHaveText([/42/, /cancelled/, /42/, /cancelled/, "8", "0 left"]);
});

test("says what failed, and the next run works @engines", async ({ page }) => {
  const { press, said, state } = await start(page);
  // The browser writes these errors into the console as well, and should.
  page.removeAllListeners("console");
  page.removeAllListeners("pageerror");
  await press("Crash");
  await said.toHaveText([/^failed: Error: .*gone/]);
  await press("Sum");
  await press("A function");
  await said.toHaveText([/gone/, "42", /^failed: DataCloneError/]);
  await press("Sum");
  await said.toHaveCount(4);
  await press("Another file");
  // The worker that is there goes on. The file counts for the next one.
  await press("Sum");
  await said.toHaveCount(5);
  await press("Cancel");
  await press("Sum");
  await said.toHaveText([/gone/, "42", /Clone/, "42", "42", /can't be loaded/]);
  await state.toHaveText("idle");
});
