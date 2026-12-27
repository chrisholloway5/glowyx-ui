/**
 * Puts the code of the guide to forms into a new Next.js app, as it is printed, with the form libraries
 * that npm has today, builds it, and fills the forms in as a visitor does:
 * `npm run build && node scripts/docs/check-forms.ts`. `glowyx-ui` is the package of this checkout.
 * `--keep` leaves the app.
 */
import { deepStrictEqual } from "node:assert/strict";
import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { chromium, type Page } from "@playwright/test";
import {
  formFiles,
  formPackages,
  sendsToAction,
  sendsWithFetch,
} from "../../apps/docs/src/content/form-files.ts";
import { readSnippet } from "../../apps/docs/src/content/recipes.ts";
import { packPackage, type } from "./local-package.ts";

const repo = join(import.meta.dirname, "..", "..");

/** A file of the guide with some of its lines in other words. */
export function reworded(code: string, from: Record<string, string>, to: Record<string, string>) {
  return Object.entries(from).reduce((text, [name, words]) => {
    if (text.split(words).length !== 2) throw new Error(`Not once in the form: ${words}`);
    return text.replace(words, () => to[name] ?? "");
  }, code);
}

const pageOf = (name: string, file: string) =>
  `import { ${name} } from "@/components/${file}";

export default function Page() {
  return <${name} />;
}
`;

/** Every file that goes into the new app, by its path there. */
export function filesOfApp(): Record<string, string> {
  const printed = Object.entries(formFiles).map(([file, path]) => [path, `${readSnippet(file)}\n`]);
  return {
    ...Object.fromEntries(printed),
    "components/booking-fetch-form.tsx": `${reworded(readSnippet("forms-zod.tsx"), sendsToAction, sendsWithFetch)}\n`,
    "app/globals.css": '@import "tailwindcss";\n@import "glowyx-ui/theme.css";\n',
    "app/action/page.tsx": pageOf("BookingForm", "booking-form"),
    "app/fetch/page.tsx": pageOf("BookingForm", "booking-fetch-form"),
    "app/hook-form/page.tsx": pageOf("BookingForm", "booking-hook-form"),
    "app/tanstack/page.tsx": `"use client";

import { NewsletterForm } from "@/components/newsletter-form";

export default function Page() {
  return (
    <NewsletterForm
      send={async ({ email }) =>
        email === "ada@example.com"
          ? { ok: false, errors: { email: "This address is on the list already." } }
          : { ok: true }
      }
    />
  );
}
`,
  };
}

/** What somebody meets in a form: its messages, the field with the focus, and what is read out. */
interface Met {
  messages: string[];
  focus: string;
  said: string;
  status: string;
}

const meet = (page: Page): Promise<Met> =>
  page.evaluate(() => {
    const textOf = (element: Element | null | undefined) => element?.textContent?.trim() ?? "";
    const focused = document.activeElement;
    return {
      messages: [...document.querySelectorAll("[data-slot=field-error]")].map(textOf),
      focus: textOf(focused?.closest("[data-slot=field]")?.querySelector("label") ?? focused),
      said: textOf(document.querySelector("[data-slot=form-live-error]")),
      status: textOf(document.querySelector("p[role=status]")),
    };
  });

/** Waits until the form is as it should be, and says how it is instead. */
async function expectMet(page: Page, step: string, wanted: Partial<Met>) {
  const whole: Met = { messages: [], focus: "", said: "", status: "", ...wanted };
  const until = Date.now() + 5000;
  let met = await meet(page);
  while (JSON.stringify(met) !== JSON.stringify(whole) && Date.now() < until) {
    await page.waitForTimeout(100);
    met = await meet(page);
  }
  deepStrictEqual(met, whole, `${new URL(page.url()).pathname}, ${step}`);
}

const badEmail = "Enter an address like ada@example.com.";
const terms = "I accept the terms";

/** Fills in one of the booking forms, wrong first. */
async function bookSeats(page: Page, says: { full?: string }) {
  const book = page.getByRole("button", { name: "Book" });
  const email = page.getByLabel("Email");
  const messages = [badEmail, "Choose a workshop.", "Accept the terms to book."];
  await book.click();
  await expectMet(page, "sent empty", { messages, focus: "Email" });
  await page.keyboard.press("Enter");
  await expectMet(page, "sent from the wrong field", { messages, focus: "Email", said: badEmail });
  // From the start again, so that what is read out has gone.
  await page.reload({ waitUntil: "networkidle" });
  await email.fill("ada@example.com");
  await book.click();
  await expectMet(page, "without a workshop", { messages: messages.slice(1), focus: "Workshop" });
  await page.keyboard.press("Enter");
  await page.getByRole("option", { name: "Pottery" }).click();
  await page.getByLabel("Seats").fill("9");
  await page.getByRole("checkbox", { name: terms }).click();
  await book.click();
  await expectMet(page, "nine seats", { messages: ["Book four seats at most."], focus: "Seats" });
  await page.getByLabel("Seats").fill("2");
  await book.click();
  await expectMet(page, "an address the server knows", {
    messages: ["This address has a booking already."],
    focus: "Email",
  });
  await email.fill("grace@example.com");
  if (says.full) {
    await page.getByRole("combobox", { name: "Workshop" }).click();
    await page.getByRole("option", { name: "Woodwork" }).click();
    await book.click();
    await expectMet(page, "a full workshop", { focus: "Book", status: says.full });
    await page.getByRole("combobox", { name: "Workshop" }).click();
    await page.getByRole("option", { name: "Weaving" }).click();
  }
  await book.click();
  await expectMet(page, "all right", { focus: "Book", status: "You’re booked." });
}

async function subscribe(page: Page) {
  const send = page.getByRole("button", { name: "Subscribe" });
  await send.click();
  await expectMet(page, "sent empty", { messages: [badEmail], focus: "Email" });
  await page.getByLabel("Email").fill("ada@example.com");
  await send.click();
  await expectMet(page, "an address the server knows", {
    messages: ["This address is on the list already."],
    focus: "Email",
  });
  await page.getByLabel("Email").fill("grace@example.com");
  await send.click();
  await expectMet(page, "all right", { focus: "Subscribe", status: "You’re on the list." });
}

const full = "Woodwork is full. Choose another workshop.";
const visits: Record<string, (page: Page) => Promise<void>> = {
  action: (page) => bookSeats(page, { full }),
  fetch: (page) => bookSeats(page, {}),
  "hook-form": (page) => bookSeats(page, { full }),
  tanstack: subscribe,
};

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
}

/** Starts the built app and waits for its first answer. */
async function start(app: string): Promise<{ base: string; server: ChildProcess }> {
  const port = await freePort();
  const next = join(app, "node_modules", "next", "dist", "bin", "next");
  const server = spawn(process.execPath, [next, "start", "--port", String(port)], {
    cwd: app,
    stdio: ["ignore", "inherit", "inherit"],
  });
  const base = `http://localhost:${port}`;
  for (let tries = 0; tries < 60; tries += 1) {
    if (server.exitCode !== null) break;
    const reply = await fetch(`${base}/action`).catch(() => undefined);
    if (reply?.ok) return { base, server };
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  server.kill();
  throw new Error("The app doesn't start");
}

/** Goes through every form, and gives what was wrong. */
async function visit(base: string): Promise<string[]> {
  const failed: string[] = [];
  const browser = await chromium.launch();
  for (const [path, fillIn] of Object.entries(visits)) {
    const page = await browser.newPage();
    page.on("pageerror", (error) => failed.push(`/${path}: ${error.message}`));
    try {
      await page.goto(`${base}/${path}`, { waitUntil: "networkidle" });
      await fillIn(page);
      console.log(`/${path}: works`);
    } catch (error) {
      failed.push(`/${path}: ${error instanceof Error ? error.message : error}`);
    }
    await page.close();
  }
  await browser.close();
  return failed;
}

async function main() {
  if (!existsSync(join(repo, "packages", "ui", "dist", "styles.css")))
    throw new Error("Build the package first: npm run build");
  const work = mkdtempSync(join(tmpdir(), "glowyx-forms-"));
  const app = join(work, "my-app");
  let failed: string[] = [];
  let server: ChildProcess | undefined;
  try {
    const tarball = await packPackage(work);
    await type("npx create-next-app@latest my-app --yes --eslint", work);
    await type(`npm install "glowyx-ui@file:${tarball}"`, app);
    for (const line of Object.values(formPackages)) await type(line, app);
    for (const [path, code] of Object.entries(filesOfApp())) {
      const file = join(app, path);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, code);
    }
    // What a new app's own rules say of the code, then its types, in the build.
    await type("npm run lint", app);
    await type("npm run build", app);
    const { dependencies } = JSON.parse(readFileSync(join(app, "package.json"), "utf8"));
    console.log(dependencies);
    const running = await start(app);
    server = running.server;
    failed = await visit(running.base);
  } finally {
    // Windows keeps the folder of a program that hasn't ended yet.
    if (server?.kill()) await once(server, "exit");
    if (process.argv.includes("--keep")) console.log(`\nThe app is in ${app}`);
    else rmSync(work, { recursive: true, force: true, maxRetries: 5 });
  }
  for (const line of failed) console.error(line);
  if (failed.length > 0) process.exitCode = 1;
  else console.log("\nEvery form of the guide works");
}

if (process.argv[1] === import.meta.filename) await main();
