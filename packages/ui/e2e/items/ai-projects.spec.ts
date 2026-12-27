import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "ai-projects", show: "block" };

const box = (page: Page) => page.getByRole("textbox", { name: "Your question" });
const part = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

const updatedAt = Date.parse("2026-06-18T06:40:00Z");
const chats = Array.from({ length: 100 }, (_, at) => ({
  id: `chat-${at}`,
  title: "Letter to the neighbours",
  href: `#chat-${at}`,
  preview: `Number ${at}.`,
  updatedAt: updatedAt - at * 1000,
}));
const project = { instructions: "Be brief.", files: [], chats: [], updatedAt };
const sample = {
  openId: "fair",
  unanswered: "Nobody has read it.",
  projects: [
    { ...project, id: "fair", name: "Fair", chats },
    { ...project, id: "roof", name: "Roof", instructions: "" },
  ],
};

test("what goes along stands beside the chats where there is room, and below them where not", async ({
  page,
}) => {
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    await openPiece(page, show);
    const [list, instructions] = [
      await part(page, "Chats").boundingBox(),
      await part(page, "Instructions").boundingBox(),
    ];
    const isBeside = (instructions?.x ?? 0) >= (list?.x ?? 0) + (list?.width ?? 0);
    expect(isBeside, `${width} px`).toBe(width >= 1024);
    await expect(box(page), `${width} px`).toBeInViewport({ ratio: 1 });
    expect(await sideways(page), `${width} px`).toBeLessThanOrEqual(0);
  }
});

test("on a phone the box leads to the instructions, which are changed in their place", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show, { props: { sample } });
  await page.getByRole("button", { name: "Instructions", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Instructions" })).toBeInViewport();
  await page.getByRole("button", { name: "Change the instructions" }).click();
  const field = page.getByRole("textbox", { name: "Instructions" });
  await expect(field).toBeFocused();
  await page.keyboard.type(" Be kind.");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(part(page, "Instructions").getByText("Be brief. Be kind.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Change the instructions" })).toBeFocused();
});

test("one of a hundred chats with the same title is found, moved and brought back", async ({
  page,
}) => {
  await openPiece(page, show, { props: { sample } });
  const rows = part(page, "Chats").getByRole("listitem");
  await expect(rows).toHaveCount(10);
  await page.getByRole("searchbox", { name: "Search in these chats" }).fill("neighbours 77");
  await expect(rows).toHaveCount(1);
  await rows.getByRole("button", { name: "Options for Letter to the neighbours" }).press("Enter");
  await page.getByRole("menuitem", { name: "Move to" }).press("Enter");
  await page.getByRole("menuitem", { name: "Roof" }).press("Enter");
  await expect(rows).toHaveCount(0);
  const heading = page.getByRole("heading", { name: "Chats" });
  await expect(heading).toBeFocused();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(rows).toHaveCount(1);
  await expect(heading).toBeFocused();
});

test("a question begins a chat, which says that nobody has read it", async ({ page }) => {
  await openPiece(page, show, { props: { sample } });
  await box(page).fill("Who rings the bell?");
  await box(page).press("Enter");
  const first = part(page, "Chats").getByRole("listitem").first();
  await expect(first).toContainText("Who rings the bell?");
  await expect(first).toContainText("Nobody has read it.");
  await expect(box(page)).toHaveValue("");
});

test("a file for which there is no room is refused in words, and a smaller one is taken", async ({
  page,
}) => {
  await openPiece(page, show, {
    props: { sample, uploads: { accept: ".txt", maxSize: 5000, room: 3000 } },
  });
  const file = (name: string, size: number) => ({
    name,
    mimeType: "text/plain",
    buffer: Buffer.alloc(size, "a"),
  });
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles([file("plan.txt", 2000), file("orders.txt", 4000)]);
  const files = part(page, "Files");
  await expect(files.getByText(/^orders\.txt has 4 kB, and 1 kB are left\./)).toBeVisible();
  await expect(files.getByRole("listitem")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "1 file" })).toBeVisible();
});

test("a new project needs a name, and opens with the focus on it", async ({ page }) => {
  await openPiece(page, show, { props: { sample } });
  await page.getByRole("button", { name: "All projects" }).click();
  await expect(page.getByRole("heading", { name: "Projects" })).toBeFocused();
  await page.getByRole("button", { name: "New project" }).click();
  const name = page.getByRole("textbox", { name: "Name" });
  await name.press("Enter");
  await expect(page.getByText("Give it a name.").first()).toBeVisible();
  await name.fill("Choir");
  await name.press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "Choir" })).toBeVisible();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("heading", { level: 1, name: "Choir" })).toBeFocused();
});

test("nothing is deleted before one has read how much it is", async ({ page }) => {
  await openPiece(page, show, { props: { sample } });
  await page.getByRole("button", { name: "Options for this project" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  const window = page.getByRole("alertdialog", { name: "Delete Fair?" });
  await expect(window).toContainText("Its 100 chats and 0 files are deleted");
  await window.getByRole("button", { name: "Delete" }).click();
  await expect(window).toBeHidden();
  await expect(page.getByRole("heading", { name: "Projects" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Fair", exact: true })).toBeHidden();
  await expect(page.getByRole("button", { name: "Roof", exact: true })).toBeVisible();
});

test("the keyboard goes on where it was when a chat moves away and a file is taken out", async ({
  page,
}) => {
  await openPiece(page, show);
  const chats = page.getByRole("region", { name: "Chats" });
  await chats
    .getByRole("button", { name: /^Options for / })
    .first()
    .press("Enter");
  await page.getByRole("menuitem", { name: "Take it out of the project" }).press("Enter");
  await expect(chats.getByRole("heading", { name: "Chats" })).toBeFocused();
  await page.getByRole("button", { name: "Undo" }).press("Enter");
  await expect(chats.getByRole("heading", { name: "Chats" })).toBeFocused();

  const files = page.getByRole("region", { name: "Files" });
  await files
    .getByRole("button", { name: /^Take .* out$/ })
    .first()
    .press("Enter");
  await expect(files.getByRole("heading", { name: "Files" })).toBeFocused();

  // Back from the pile of those that were put away.
  await page.getByRole("button", { name: "Options for this project" }).press("Enter");
  await page.getByRole("menuitem", { name: "Put away" }).press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await page.getByRole("button", { name: /^Put away \(/ }).press("Enter");
  await page.getByRole("button", { name: "Bring back" }).first().press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});
