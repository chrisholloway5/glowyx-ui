import { expect, type Page, test } from "@playwright/test";
import { listen } from "./heard.js";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "sign-up-card", show: "block" };

const name = (page: Page) => page.getByLabel("Your name");
const email = (page: Page) => page.getByLabel("Email address");
const password = (page: Page) => page.getByLabel("Password", { exact: true });
const button = (page: Page) => page.getByRole("button", { name: "Create account", exact: true });

/** The sample answers by what stands before the @: `leaked`, `wait`, `offline` or `taken`. */
const type = async (page: Page, address: string, word = "otter gravel violin") => {
  await name(page).fill("Ada Okafor");
  await email(page).fill(address);
  await password(page).fill(word);
};

test("says how hard the password is to guess once, after a pause, and moves nothing by it", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const heard = await listen(page);
  const before = await button(page).boundingBox();
  await password(page).pressSequentially("abcdef");
  await expect(page.getByText("Leave out rows such as abc.")).toBeVisible();
  await expect.poll(heard).toEqual([expect.stringMatching(/^Password strength: .*abc\.$/)]);
  await password(page).fill("otter gravel violin");
  await expect.poll(heard).toHaveLength(2);
  expect((await heard())[1]).toMatch(/^Password strength: (Good|Strong)\./);
  expect(await button(page).boundingBox()).toEqual(before);
});

test("leads to the password that the server refuses, and says why once", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  await type(page, "leaked@example.com");
  // What the bars say comes first.
  await page.waitForTimeout(1200);
  const heard = await listen(page);
  await password(page).press("Enter");
  await expect(password(page)).toHaveAccessibleDescription(/leak from another site/);
  await expect.poll(heard).toEqual([expect.stringMatching(/^This password was in a leak/)]);
  await expect(name(page)).toHaveValue("Ada Okafor");
  await expect(email(page)).toHaveValue("leaked@example.com");
  await expect(password(page)).toBeFocused();
});

test("offers the address that was meant, and takes it with one press", async ({ page }) => {
  await openPiece(page, show);
  await email(page).fill("ada@gmial.com");
  await name(page).click();
  await page.getByRole("button", { name: "Use ada@gmail.com" }).click();
  await expect(email(page)).toHaveValue("ada@gmail.com");
  await expect(page.getByText("Did you mean")).toBeHidden();
});

test("sends at the first press after the last letter", async ({ page }) => {
  await openPiece(page, show);
  await type(page, "ada@example.org");
  await password(page).focus();
  await button(page).click();
  await expect(button(page)).toHaveAttribute("aria-busy", "true");
  await expect(page.getByText("This is a sample")).toBeVisible();
});

test("without scripts: says so in place of the form, or posts it where it is told", async ({
  browser,
  page,
}) => {
  await openPiece(page, show);
  const still = await withoutScripts(browser, page);
  await expect(still.getByText(/needs JavaScript/)).toBeVisible();
  await expect(button(still)).toBeHidden();
  await still.context().close();

  await openPiece(page, show, { props: { action: "/api/sign-up" } });
  const posting = await withoutScripts(browser, page);
  await type(posting, "ada@example.org", "otter");
  const [request] = await Promise.all([
    posting.waitForRequest(/api\/sign-up/),
    button(posting).click(),
  ]);
  expect(request.method()).toBe("POST");
  expect(request.postData()).toBe("name=Ada+Okafor&email=ada%40example.org&password=otter");
  await posting.context().close();
});
