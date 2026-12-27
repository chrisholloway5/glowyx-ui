import { expect, type Page, test } from "@playwright/test";
import { listen } from "./heard.js";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "new-password", show: "block" };

const password = (page: Page) => page.getByLabel("New password", { exact: true });
const button = (page: Page) => page.getByRole("button", { name: "Save and sign in" });
const title = (page: Page) => page.getByRole("heading", { level: 1 });

test("takes the secret out of the address, and leaves no way back to it", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const before = await page.evaluate(() => {
    const url = new URL(location.href);
    url.searchParams.set("token", "s3cret");
    url.searchParams.set("next", "/orders");
    history.replaceState(null, "", url);
    return history.length;
  });
  await page.reload();
  await expect(password(page)).toBeVisible();
  await expect.poll(() => new URL(page.url()).searchParams.get("token")).toBeNull();
  expect(new URL(page.url()).searchParams.get("next")).toBe("/orders");
  expect(await page.evaluate(() => history.length)).toBe(before);
});

test("says once why a password won't do, and leaves it to be typed over", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  await password(page).fill("same otter gravel violin");
  // What the bars say comes first.
  await page.waitForTimeout(1200);
  const heard = await listen(page);
  await password(page).press("Enter");
  await expect(password(page)).toHaveAccessibleDescription(/the password you have had/);
  await expect(password(page)).toBeFocused();
  await expect.poll(heard).toEqual([expect.stringMatching(/^That is the password you have had/)]);
  await password(page).pressSequentially("another otter gravel violin");
  await button(page).click();
  await expect(page.getByText("This is a sample")).toBeVisible();
});

test("shows the way to a new link in place of the form, once this one has died", async ({
  page,
}) => {
  await openPiece(page, show);
  await password(page).fill("late otter gravel violin");
  await button(page).click();
  await expect(title(page)).toHaveText("This link no longer works");
  await expect(title(page)).toBeFocused();
  await expect(password(page)).toBeHidden();
  await expect(page.getByRole("link", { name: "Ask for a new link" })).toBeVisible();
});

test("without scripts: posts the password, whose it is and the secret where it is told", async ({
  browser,
  page,
}) => {
  await openPiece(page, show, { props: { action: "/api/new-password", token: "s3cret" } });
  const still = await withoutScripts(browser, page);
  await password(still).fill("otter gravel");
  const [request] = await Promise.all([
    still.waitForRequest(/api\/new-password/),
    button(still).click(),
  ]);
  expect(request.method()).toBe("POST");
  expect(Object.fromEntries(new URLSearchParams(request.postData() ?? ""))).toEqual({
    token: "s3cret",
    username: "ada@example.com",
    password: "otter gravel",
    signOutOthers: "on",
  });
  await still.context().close();
});
