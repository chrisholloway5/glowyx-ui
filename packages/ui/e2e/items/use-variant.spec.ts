import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-variant");

test("is the same after loading again and in two tabs that open at once @engines", async ({
  page,
  context,
}) => {
  const other = await context.newPage();
  await open(page, "Page", { hydrate: "never" });
  await expect(page.locator("output")).toHaveText("not known");
  await Promise.all([open(page, "Page"), open(other, "Page")]);
  const [here, there] = [page.locator("output"), other.locator("output")];
  await expect(here).toHaveText(/version/);
  await expect(there).toHaveText(/version/);
  await expect
    .poll(async () => (await here.textContent()) === (await there.textContent()))
    .toBe(true);
  const chosen = (await here.textContent()) ?? "";
  await open(page, "Page");
  await expect(here).toHaveText(chosen);
});
