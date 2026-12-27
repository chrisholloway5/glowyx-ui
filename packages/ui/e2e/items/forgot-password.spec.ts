import { expect, type Page, test } from "@playwright/test";
import { listen } from "./heard.js";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "forgot-password", show: "block" };

const email = (page: Page) => page.getByLabel("Email address");
const button = (page: Page) => page.getByRole("button", { name: "Send the link" });
const title = (page: Page) => page.getByRole("heading", { level: 1 });

test("answers in the place of the question, with the focus on the title, and leads back into the field", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  await email(page).fill("ada@exmaple.org");
  await email(page).press("Enter");
  await expect(title(page)).toHaveText("Look in your inbox");
  await expect(title(page)).toBeFocused();
  await expect(page.getByText("If ada@exmaple.org has an account")).toBeVisible();
  await page.getByRole("button", { name: "Use another address" }).click();
  await expect(email(page)).toBeFocused();
  await expect(email(page)).toHaveValue("ada@exmaple.org");
});

test("sends the mail again when it is time, and says that once", { tag: "@engines" }, async ({
  page,
}) => {
  await openPiece(page, show);
  await email(page).fill("ada@example.org");
  // The wait is measured by the clock of the page.
  await page.clock.install();
  await button(page).click();
  await page.clock.runFor(1000);
  await expect(title(page)).toHaveText("Look in your inbox");
  const again = page.getByRole("button", { name: "Send again" });
  await expect(again).toHaveAttribute("aria-disabled", "true");
  await expect(again).toHaveAccessibleDescription(/again in \d+ seconds/);
  const heard = await listen(page);
  await page.clock.runFor(31_000);
  await expect(again).not.toHaveAttribute("aria-disabled", "true");
  await again.click();
  await page.clock.runFor(1000);
  await expect(page.getByText("Only the newest link works")).toBeVisible();
  expect(await heard()).toEqual(["Sent again. Only the newest link works."]);
  await expect(again).toBeFocused();
});

test("breaks a long address after the @ on a narrow phone, and loses no letter", async ({
  page,
}) => {
  await page.setViewportSize({ width: 240, height: 700 });
  const defaultEmail = "margarethe.vandenberg@harbour-studio.example";
  await openPiece(page, show, { props: { defaultEmail, defaultSent: true } });
  const address = page.getByText(defaultEmail);
  await expect(address).toBeVisible();
  const lines = await address.evaluate((element) =>
    [...element.childNodes]
      .filter((node) => node.textContent !== "")
      .map((node) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return [...new Set([...range.getClientRects()].map(({ top }) => Math.round(top)))];
      }),
  );
  expect(lines).toHaveLength(2);
  expect(lines[1]?.[0]).toBeGreaterThan(lines[0]?.at(-1) ?? Number.POSITIVE_INFINITY);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(240);
});

test("without scripts: shows the other ways, and posts the address where it is told", async ({
  browser,
  page,
}) => {
  await openPiece(page, show, { props: { action: "/api/forgot-password" } });
  await expect(page.getByText("The owner of your workspace")).toBeHidden();
  const still = await withoutScripts(browser, page);
  await expect(still.getByText("The owner of your workspace")).toBeVisible();
  await email(still).fill("ada@example.org");
  const [request] = await Promise.all([
    still.waitForRequest(/api\/forgot-password/),
    button(still).click(),
  ]);
  expect(request.method()).toBe("POST");
  expect(request.postData()).toBe("email=ada%40example.org");
  await still.context().close();
});
