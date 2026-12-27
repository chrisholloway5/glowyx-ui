import { expect, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-send-on-leave");

test("leaving the page sends the words, once @engines", async ({ page }) => {
  const sent: (string | null)[] = [];
  await page.context().route("**/api/leave", async (route) => {
    sent.push(route.request().postData());
    await route.fulfill({ status: 204 });
  });
  await page.route("**/elsewhere", (route) =>
    route.fulfill({ contentType: "text/html", body: "<title>Elsewhere</title><p>Gone" }),
  );
  await open(page, "Note");
  await page.getByLabel("Note").fill("See you Monday");
  await page.goto("http://127.0.0.1:4320/elsewhere");
  await expect.poll(() => sent).toEqual(['{"note":"See you Monday"}']);
});
