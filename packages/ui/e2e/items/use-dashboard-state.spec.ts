import { expect, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-dashboard-state");

test("Back and a reload bring the filters back @engines", async ({ page }) => {
  await open(page, "Dashboard");
  const said = page.getByRole("status");
  const search = () => page.evaluate(() => location.search);
  await page.getByRole("button", { name: "Germany" }).click();
  await expect(said).toHaveText("Last 30 days, Germany");
  const steps = await page.evaluate(() => history.length);
  await page.getByLabel("Name").pressSequentially("oak");
  await expect.poll(search).toBe("?country=de&name=*oak*");
  expect(await page.evaluate(() => history.length)).toBe(steps);
  await expect(page.getByLabel("Name")).toBeFocused();

  // The page is served at its bare address only, so the one with the query gets the same.
  const body = await page.evaluate(() => fetch(location.pathname).then((answer) => answer.text()));
  await page.route(
    (url) => url.search !== "",
    (route) => route.fulfill({ contentType: "text/html", body }),
  );
  await page.reload();
  await expect(said).toHaveText("Last 30 days, Germany, Name contains oak");
  await page.goBack();
  await expect(said).toHaveText("Last 30 days");
});
