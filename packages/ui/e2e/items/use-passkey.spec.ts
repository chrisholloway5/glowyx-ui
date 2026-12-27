import { expect, type Page, test } from "@playwright/test";
import { needs } from "./engines.js";
import { itemPage } from "./page.js";

const { open } = itemPage("use-passkey");

/** Opens the scene at localhost: a passkey belongs to a domain, and 127.0.0.1 is none. */
async function openAtLocalhost(page: Page) {
  const answers = new Map<string, { contentType: string; body: string }>();
  const keep = page.waitForResponse(/Account$/);
  const keepScript = page.waitForResponse(/Account\.js$/);
  await open(page, "Account");
  for (const response of [await keep, await keepScript]) {
    const { pathname } = new URL(response.url());
    answers.set(pathname, {
      contentType: response.headers()["content-type"] ?? "",
      body: (await response.text()).replaceAll("http://127.0.0.1:4320", "http://localhost:4320"),
    });
  }
  await page.route("http://localhost:4320/**", (route) =>
    route.fulfill(answers.get(new URL(route.request().url()).pathname) ?? { status: 404 }),
  );
  await page.goto("http://localhost:4320/items-fixture/use-passkey/Account");
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
}

/** A device with a passkey store, as Chromium can pretend to have. */
async function addDevice(page: Page) {
  const session = await page.context().newCDPSession(page);
  await session.send("WebAuthn.enable");
  const { authenticatorId } = await session.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: false,
    },
  });
  return () =>
    session.send("WebAuthn.setAutomaticPresenceSimulation", { authenticatorId, enabled: true });
}

test("a passkey is made and signs in, past a quiet request that waits", async ({
  page,
  browserName,
}) => {
  needs("a passkey", browserName);
  // First the device: without one, a browser without a window turns the quiet request down.
  const answerFromNowOn = await addDevice(page);
  await openAtLocalhost(page);
  const log = page.getByRole("listitem");
  await expect(page.getByTestId("support")).toHaveText("suggestions");
  await expect(log).toHaveText(["options"]);

  // Whether the device answers is settled when it is asked, so the quiet request goes on waiting.
  await answerFromNowOn();
  await page.getByRole("button", { name: "Create" }).click();
  await expect(log).toHaveText(["options", "create webauthn.create"]);

  await page.getByRole("button", { name: "Sign in" }).focus();
  await page.keyboard.press("Enter");
  await expect(log.last()).toHaveText("sign-in webauthn.get YWRh");
  await expect(page.getByRole("status")).toHaveText("");
  await expect(page.getByRole("button", { name: "Sign in" })).toBeFocused();
});

test("at an address without a domain nothing is offered", async ({ page, browserName }) => {
  await open(page, "Account");
  await expect(page.getByTestId("support")).toHaveText("none");
  await page.getByRole("button", { name: "Sign in" }).click();
  // Playwright's WebKit has no passkeys at any address, unlike Safari.
  const reason = browserName === "webkit" ? "unsupported" : "insecure";
  await expect(page.getByRole("status")).toContainText(reason);
});
