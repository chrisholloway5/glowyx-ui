import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "invite-accept", show: "block" };

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const title = (page: Page) => page.getByRole("heading", { level: 1 });

test("joins only by a press, and asks nothing by itself", { tag: "@engines" }, async ({ page }) => {
  await openPiece(page, show);
  const sent: string[] = [];
  page.on("request", (request) => sent.push(`${request.method()} ${request.url()}`));
  await expect(title(page)).toHaveText("Ines Farrow invites you to Harbour Studio");
  await button(page, "Join").focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Join")).toHaveAttribute("aria-busy", "true");
  await expect(page.getByText("This is a sample")).toBeVisible();
  expect(sent.filter((one) => !one.startsWith("GET"))).toEqual([]);
});

test("makes an account for the invited address, and tells when the invitation has died", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show, { props: { state: "new" } });
  expect(await page.locator("input[name=email]").getAttribute("readonly")).not.toBeNull();
  await page.getByRole("textbox", { name: "Your name" }).fill("Ada Berg");
  const password = page.getByLabel("Password", { exact: true });
  await password.fill("gone with seven tugboats");
  await password.press("Enter");
  await expect(title(page)).toHaveText("This invitation has run out");
  await expect(title(page)).toBeFocused();
  await expect(password).toHaveCount(0);
  await button(page, "Ask Ines Farrow for a new one").click();
  await expect(page.getByText("You get an email as soon as there is an answer.")).toBeVisible();
});

test("keeps the button in sight on a small phone, and off what has the focus", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 420 });
  await openPiece(page, show);
  await expect(button(page, "Join")).toBeInViewport({ ratio: 1 });
  const last = page.getByRole("link", { name: "Not now" });
  await last.focus();
  await expect(last).toBeInViewport({ ratio: 1 });
  const [join, later] = await Promise.all([button(page, "Join").boundingBox(), last.boundingBox()]);
  expect((join?.y ?? 0) + (join?.height ?? 0)).toBeLessThanOrEqual(later?.y ?? 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("without scripts: posts the press where it is told, and else says so", async ({
  browser,
  page,
}) => {
  await openPiece(page, show, { props: { action: "/api/join" } });
  const still = await withoutScripts(browser, page);
  const [request] = await Promise.all([
    still.waitForRequest(/api\/join/),
    button(still, "Join").click(),
  ]);
  expect(request.method()).toBe("POST");
  expect(request.postData()).toContain("as=invited");
  await still.context().close();
  await openPiece(page, show);
  const silent = await withoutScripts(browser, page);
  await expect(silent.getByText(/needs JavaScript/)).toBeVisible();
  await expect(button(silent, "Join")).toBeHidden();
  await silent.context().close();
});
