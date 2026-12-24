import { expect, type Locator } from "@playwright/test";

export interface MenuWay {
  by: "mouse" | "keys";
  /** Whether the menu has stopped moving each time before the next step, as with most people. */
  pace: "quick" | "slow";
}

/** The ways through a menu that opens a dialog. What has the focus in the end depends on none. */
export const menuWays: MenuWay[] = [
  { by: "mouse", pace: "quick" },
  { by: "mouse", pace: "slow" },
  { by: "keys", pace: "quick" },
  { by: "keys", pace: "slow" },
];

/** Opens the menu of a button, chooses an entry, and closes the dialog that it opens with Escape. */
export async function askFromMenu(
  { by, pace }: MenuWay,
  { button, entry, dialog }: { button: Locator; entry: string; dialog: Locator },
) {
  const page = button.page();
  // By the attribute: a role isn't found any more while the menu fades out behind the dialog.
  const menu = page.locator("[role=menu]");
  const item = page.getByRole("menuitem", { name: entry });
  await (by === "mouse" ? button.click() : button.press("Enter"));
  if (pace === "slow") await expect(menu).toHaveCSS("opacity", "1");
  await (by === "mouse" ? item.click() : item.press("Enter"));
  await expect(dialog).toBeVisible();
  if (pace === "slow") {
    await expect(menu).toHaveCount(0);
    await expect(dialog.locator(":focus")).toHaveCount(1);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(menu).toHaveCount(0);
}
