import { expect, type Page, test } from "@playwright/test";
import { listen } from "./heard.js";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "sign-in-card", show: "block" };

const username = (page: Page) => page.getByLabel("Email address");
const password = (page: Page) => page.getByLabel("Password", { exact: true });
const button = (page: Page) => page.getByRole("button", { name: "Sign in", exact: true });

/** The sample answers by the password: `wrong`, `wait` or `offline`. */
const type = async (page: Page, word: string) => {
  await username(page).fill("ada@example.com");
  await password(page).fill(word);
};

test("says that the pair doesn't match once, and leaves the password ready to type over", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const heard = await listen(page);
  await type(page, "wrong");
  // From the button the focus moves to the field, whose words are read with it.
  await button(page).click();
  await expect(password(page)).toBeFocused();
  await expect(password(page)).toHaveAccessibleDescription(/^Address and password don’t match/);
  expect(await heard()).toEqual([]);
  const marked = () =>
    password(page).evaluate((field: HTMLInputElement) =>
      field.value.slice(field.selectionStart ?? 0, field.selectionEnd ?? 0),
    );
  expect(await marked()).toBe("wrong");
  // From the field itself it can't move, so a region says it.
  await password(page).press("Enter");
  await expect.poll(heard).toEqual([expect.stringMatching(/^Address and password don’t match/)]);
  await expect(username(page)).toHaveValue("ada@example.com");
  await password(page).pressSequentially("right");
  await expect(password(page)).toHaveValue("right");
});

test("keeps the button where it was when there is something to say, and says it once", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await openPiece(page, show);
  const heard = await listen(page);
  const before = await button(page).boundingBox();
  await type(page, "wait");
  await button(page).click();
  await expect(button(page)).toHaveAttribute("aria-disabled", "true");
  await expect(button(page)).toBeFocused();
  const words = page.getByText(/one try too many\. It goes on at \d+:\d\d/);
  await expect(words).toBeInViewport({ ratio: 1 });
  expect(await button(page).boundingBox()).toEqual(before);
  expect(await heard()).toHaveLength(1);
});

test("has the button in view above a phone's keyboard, once somebody is in the password", async ({
  browserName,
  page,
}) => {
  test.skip(browserName === "webkit", "An iPhone brings a field into view in a way of its own");
  await page.setViewportSize({ width: 390, height: 440 });
  await openPiece(page, show, { props: { errand: "To open Harbour plan" } });
  await page.evaluate(() => window.scrollTo(0, 0));
  await password(page).focus();
  await expect(password(page)).toBeInViewport({ ratio: 1 });
  await expect(button(page)).toBeInViewport({ ratio: 1 });
});

test("goes from the password to its button, and only then to the link beside its label", async ({
  browserName,
  page,
}) => {
  test.skip(browserName === "webkit", "Safari's Tab passes over links");
  await openPiece(page, show);
  await password(page).focus();
  const names: (string | null)[] = [];
  for (let step = 0; step < 4; step++) {
    await page.keyboard.press("Tab");
    names.push(
      await page.evaluate(() => {
        const { ariaLabel, textContent } = document.activeElement as HTMLElement;
        return ariaLabel || textContent;
      }),
    );
  }
  expect(names).toEqual(["Show password", "Forgot your password?", "", "Sign in"]);
  const label = await page.getByText("Password", { exact: true }).boundingBox();
  const link = await page.getByRole("link", { name: "Forgot your password?" }).boundingBox();
  expect(link?.x).toBeGreaterThan((label?.x ?? 0) + 60);
  expect(link?.y).toBeLessThan((label?.y ?? 0) + 10);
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

  await openPiece(page, show, { props: { action: "/api/sign-in" } });
  const posting = await withoutScripts(browser, page);
  await expect(posting.getByText(/needs JavaScript/)).toBeHidden();
  await type(posting, "three words here");
  const [request] = await Promise.all([
    posting.waitForRequest(/api\/sign-in/),
    button(posting).click(),
  ]);
  expect(request.method()).toBe("POST");
  expect(request.url()).not.toContain("words");
  expect(request.postData()).toBe("username=ada%40example.com&password=three+words+here");
  await posting.context().close();
});
