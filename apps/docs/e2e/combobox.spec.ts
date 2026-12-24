import { expect, test } from "@playwright/test";

test("the Combobox example for several values lists and counts them, all by keyboard", async ({
  page,
}) => {
  await page.goto("/docs/components/combobox/");
  const input = page.getByRole("combobox", { name: "Fruits" });
  await expect(input).toHaveAttribute("placeholder", "2 chosen");
  await expect(input).toHaveAccessibleDescription("Chosen: Apple, Cherry.");

  await input.focus();
  await page.keyboard.type("ban");
  await page.keyboard.press("Enter");
  await expect(input).toHaveAttribute("placeholder", "3 chosen");
  await expect(input).toHaveValue("");
  await expect(input).toHaveAccessibleDescription("Chosen: Apple, Cherry, Banana.");

  // A typed choice closes the list. The arrow key opens it again, with all three ticked.
  const options = page.getByRole("option");
  await expect(options).toHaveCount(0);
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option", { selected: true })).toHaveText([
    "Apple",
    "Banana",
    "Cherry",
  ]);
  await page.keyboard.press("Escape");
  await expect(options).toHaveCount(0);

  // Choosing one again takes it away.
  for (const name of ["apple", "cherry", "banana"]) {
    await page.keyboard.type(name);
    await expect(options).toHaveCount(1);
    await page.keyboard.press("Enter");
    await expect(input).toHaveValue("");
    await expect(options).toHaveCount(0);
  }
  await expect(input).toHaveAccessibleDescription("Nothing chosen yet.");
  await expect(input).toHaveAttribute("placeholder", "e.g. Apple");
  await expect(input).toBeFocused();
});

test("the Combobox example with objects shows a name, ticks it and submits its id", async ({
  page,
}) => {
  await page.goto("/docs/components/combobox/");
  const input = page.getByRole("combobox", { name: "Assignee" });
  const submitted = page.locator("input[name=assignee]");
  await expect(input).toHaveValue("Grace Hopper");
  await expect(submitted).toHaveValue("2");
  await input.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option", { selected: true })).toHaveText("Grace Hopper");
  await page.keyboard.press("Escape");
  await input.fill("ada");
  await page.keyboard.press("Enter");
  await expect(input).toHaveValue("Ada Lovelace");
  await expect(submitted).toHaveValue("1");
});
