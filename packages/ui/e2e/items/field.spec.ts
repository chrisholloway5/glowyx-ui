import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("field");

/** What the browser would send. */
const sent = (page: Page) =>
  page
    .locator("form")
    .evaluate((element: HTMLFormElement) =>
      [...new FormData(element)].map(([name, value]) => `${name}=${value}`).join("&"),
    );

/** Keeps the warnings, which would otherwise fail the test. Gives what they say. */
async function keepWarnings(page: Page) {
  await page.addInitScript(() => {
    const said: string[] = [];
    Object.assign(window, { said });
    console.warn = (text: string) => said.push(text);
  });
  return () => page.evaluate(() => (window as unknown as { said: string[] }).said);
}

test("in a Field for each control, each has its own label, name and check", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Apart");
  const email = page.getByRole("textbox", { name: "Email" });
  const terms = page.getByRole("checkbox", { name: "Terms" });
  const send = page.getByRole("button", { name: "Send" });
  expect(await sent(page)).toBe("email=&texts=no&bass=10");

  await send.click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(terms).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("[data-slot=field-error]")).toHaveCount(2);
  await expect(page.getByRole("checkbox", { name: "News" })).not.toHaveAttribute("aria-invalid");

  await page.getByText("Email").click();
  await page.keyboard.type("a@b.nl");
  await expect(email).toHaveValue("a@b.nl");
  for (const name of ["News", "Texts", "Pro", "Offers", "Terms"]) {
    await page.getByText(name, { exact: true }).click();
  }
  for (const name of ["News", "Offers", "Terms"]) {
    await expect(page.getByRole("checkbox", { name })).toBeChecked();
  }
  await expect(page.getByRole("checkbox", { name: "Tips" })).not.toBeChecked();
  await expect(page.getByRole("switch", { name: "Texts" })).toBeChecked();
  await expect(page.getByRole("radiogroup", { name: "Plan" }).getByRole("radio")).toHaveCount(2);
  await expect(page.getByRole("radio", { name: "Pro" })).toBeChecked();
  await expect(page.getByRole("group", { name: "Topics" }).getByRole("checkbox")).toHaveCount(2);
  await expect(page.locator("[data-slot=field-error]")).toHaveCount(0);
  await page.getByRole("slider", { name: "Bass" }).press("ArrowRight");
  expect(await sent(page)).toBe(
    "email=a@b.nl&news=on&texts=on&plan=Pro&topics=Offers&bass=11&terms=yes",
  );

  await send.click();
  await expect(page.locator("output")).not.toBeEmpty();
  expect(JSON.parse(await page.locator("output").innerText())).toEqual({
    ...{ email: "a@b.nl", news: true, texts: true, plan: "Pro", topics: ["Offers"] },
    ...{ bass: 11, terms: true },
  });
});

test("on a server's page a label's text ticks its own control before React is there", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Apart", { hydrate: "never" });
  const names = ["News", "Texts", "Pro", "Offers", "Terms"];
  for (const name of names) await page.getByText(name, { exact: true }).click();
  // Not what is sent: Base UI writes a few of the values only once React is there.
  const ticked = await page
    .locator("input:checked")
    .evaluateAll((all) => all.map((one) => one.closest("label")?.textContent?.trim()));
  expect(ticked).toEqual(names);
  await page.getByText("Email").click();
  await expect(page.getByRole("textbox", { name: "Email" })).toBeFocused();
});

test("the console says once in development that a Field has two controls", {
  tag: "@engines",
}, async ({ page }) => {
  const said = await keepWarnings(page);
  await open(page, "Together");
  const once = [expect.stringContaining('"news" is sent under the name "offers"')];
  await expect.poll(said).toEqual(once);
  await page.getByText("News").click();
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator("output")).not.toBeEmpty();
  expect(await said()).toEqual(once);
});

test("the console says it of a control that comes later", {
  tag: "@engines",
}, async ({ page }) => {
  const said = await keepWarnings(page);
  await open(page, "Later");
  await page.getByRole("checkbox", { name: "Something else" }).press("Space");
  await expect(page.getByRole("textbox", { name: "What else" })).toBeVisible();
  await expect
    .poll(said)
    .toEqual([expect.stringContaining('"other" is sent under the name "what"')]);
});
