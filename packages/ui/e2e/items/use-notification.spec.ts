import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-notification");

// The others hand no worker's file to a test, and would show the messages on the desktop.
test.skip(({ browserName }) => browserName !== "chromium", "only Chromium can do it unseen");

// Playwright's small Chromium says no to every message, whatever it was allowed. The whole one takes them, and
// without the system's own messages it shows them to nobody.
test.use({
  channel: "chromium",
  launchOptions: { args: ["--disable-features=NativeNotifications,SystemNotifications"] },
});

/** A test can't leave its page for another program, so the page only says so. */
const setFocus = (page: Page, isHere: boolean) =>
  page.evaluate((isHere) => {
    document.hasFocus = () => isHere;
    window.dispatchEvent(new Event(isHere ? "focus" : "blur"));
  }, isHere);

const shown = (page: Page) =>
  page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    return (await registration.getNotifications()).map(({ title }) => title).sort();
  });

test("goes through a real worker where the page itself may not show one, as on Android", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["notifications"]);
  await context.route("**/worker.js", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      headers: { "Service-Worker-Allowed": "/" },
      body: "self.addEventListener('activate', (event) => event.waitUntil(clients.claim()));",
    }),
  );
  await page.addInitScript(() => {
    const Real = Notification;
    class Refused {
      static permission = Real.permission;
      constructor() {
        throw new TypeError(
          "Illegal constructor. Use ServiceWorkerRegistration.showNotification()",
        );
      }
    }
    Object.assign(window, { Notification: Refused });
  });
  await open(page, "Page");
  await page.evaluate(() => navigator.serviceWorker.register("/worker.js", { scope: "/" }));
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  const press = (name: string) => page.getByRole("button", { name, exact: true }).click();
  const said = expect(page.locator("output"));

  await press("One");
  await said.toHaveText("One: false");
  expect(await shown(page)).toEqual([]);

  await setFocus(page, false);
  await press("One");
  await said.toHaveText("One: true");
  await press("Three");
  await said.toHaveText("Three: true");
  await press("Two");
  await said.toHaveText("Two: true");
  expect(await shown(page)).toEqual(["Three", "Two"]);
  await press("Clear");
  await expect.poll(() => shown(page)).toEqual(["Three"]);
  await setFocus(page, true);
  await expect.poll(() => shown(page)).toEqual([]);
});
