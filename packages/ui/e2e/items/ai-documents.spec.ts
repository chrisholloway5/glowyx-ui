import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "ai-documents", show: "block" };

const files = (page: Page) => page.getByRole("list", { name: "Files", exact: true });
const talk = (page: Page) => page.getByRole("log");
const box = (page: Page) => page.getByRole("textbox", { name: "Your question" });
const reader = (page: Page) => page.getByRole("region", { name: "The file", exact: true });
const passages = (page: Page) =>
  page.getByRole("list", { name: "The passages it stands on" }).last().getByRole("button");
const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

/** So long that the words an answer points to lie far below. */
const long = [
  ...Array.from({ length: 80 }, (_, at) => `Section ${at + 1}. Nothing is said here.`),
  "The gate is shut at ten.",
  ...Array.from({ length: 80 }, (_, at) => `Section ${at + 90}. Nothing is said here.`),
].join("\n\n");
const createdAt = Date.parse("2026-06-18T06:40:00Z");
const sample = {
  intro: "",
  missing: "None.",
  nearest: "",
  unreadable: "",
  answers: [],
  files: [
    { id: "gate", name: "Gate.pdf", size: 1000, status: "ready", pages: ["Cover", long] },
    { id: "yard", name: "Yard.pdf", size: 1000, status: "ready", pages: ["The yard."] },
  ],
  turns: [
    { id: "q", from: "user", status: "done", createdAt, text: "When?" },
    {
      id: "a",
      from: "assistant",
      status: "done",
      createdAt,
      files: 2,
      text: "At ten.[^1]",
      passages: [
        { index: 1, file: "gate", name: "Gate.pdf", page: 2, quote: "The gate is shut at ten." },
      ],
    },
  ],
};

test("a passage opens beside the conversation where there is room, and over it where not", async ({
  page,
}) => {
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    await openPiece(page, show);
    await expect(files(page), `${width} px`).toBeVisible({ visible: width >= 768 });
    await expect(box(page), `${width} px`).toBeInViewport({ ratio: 1 });
    await passages(page).first().click();
    await expect(reader(page).locator("mark"), `${width} px`).toBeInViewport({ ratio: 1 });
    await expect(box(page), `${width} px`).toBeVisible({ visible: width >= 1440 });
    expect(await sideways(page), `${width} px`).toBeLessThanOrEqual(0);
  }
});

test("the words lie in sight on a long page, with the focus, and Escape leads back", async ({
  page,
}) => {
  await openPiece(page, show, { props: { sample } });
  const passage = passages(page).first();
  await passage.focus();
  await page.keyboard.press("Enter");
  const mark = reader(page).locator("mark");
  await expect(mark).toHaveText("The passage: The gate is shut at ten.");
  await expect(mark).toBeFocused();
  await expect(mark).toBeInViewport({ ratio: 1 });
  await expect(reader(page).getByText("Page 2 of 2")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(reader(page)).toBeHidden();
  await expect(passage).toBeFocused();
});

test("the keyboard keeps its place when what was pressed goes away", async ({ page }) => {
  await openPiece(page, show, { props: { sample: { ...sample, missing: "At eleven." } } });
  await page.getByRole("button", { name: "Answer once more" }).press("Enter");
  await expect(talk(page)).toContainText("At eleven.");
  await expect(box(page)).toBeFocused();

  // From the menu of a file, whose entry is gone by then.
  const options = page.getByRole("button", { name: "Options for Yard.pdf" });
  await options.press("Enter");
  await page.getByRole("menuitem", { name: "Read it" }).press("Enter");
  await expect(reader(page).getByRole("heading", { name: "Yard.pdf" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(options).toBeFocused();
});

test("a number in an answer opens the words, and the way back leads to the answer", async ({
  page,
}) => {
  await openPiece(page, show, { props: { sample } });
  const mark = talk(page)
    .getByRole("button", { name: /^Passage 1/ })
    .first();
  await mark.focus();
  await page.keyboard.press("Enter");
  await expect(reader(page).locator("mark")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(reader(page)).toBeHidden();
  await expect(mark).toBeFocused();
});

test("a phone goes from the files into one, and back to the conversation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show, { props: { sample } });
  await page.getByRole("button", { name: "Files", exact: true }).click();
  await expect(box(page)).toBeHidden();
  await files(page).getByRole("button", { name: "Open Yard.pdf" }).click();
  await expect(reader(page).getByText("The yard.")).toBeVisible();
  await expect(reader(page).getByRole("heading", { name: "Yard.pdf" })).toBeFocused();
  await reader(page).getByRole("button", { name: "Back to the conversation" }).click();
  await expect(box(page)).toBeVisible();
  await expect(talk(page)).toContainText("At ten.");
});

test("the sample answers only from the files that are ticked", async ({ page }) => {
  await openPiece(page, show);
  await page.getByRole("checkbox", { name: "Ask in all files" }).click();
  await box(page).fill("When can the work on the roof begin?");
  await box(page).press("Enter");
  await expect(page.getByText("Tick at least one file to ask in.")).toBeVisible();
  await expect(box(page)).toHaveValue("When can the work on the roof begin?");

  await page.getByRole("checkbox", { name: "Ask in Quote for the roof.pdf" }).click();
  await box(page).press("Enter");
  await expect(talk(page)).toContainText("On 3 August. It takes five weeks.");
  await expect(passages(page)).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Copy the answer" })).toHaveCount(3);
  await passages(page).first().click();
  await expect(reader(page).locator("mark")).toContainText("can begin on 3 August.");
});

test("a text file is read in the browser and asked at once, and another kind is refused", async ({
  page,
}) => {
  await openPiece(page, show, { props: { sample: { ...sample, files: [], turns: [] } } });
  const buffer = Buffer.from("The bins are full.");
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles([
      { name: "Bins.txt", mimeType: "text/plain", buffer },
      { name: "photo.exe", mimeType: "application/octet-stream", buffer },
    ]);
  await expect(page.getByText("photo.exe is of a kind that can't be read here.")).toBeVisible();
  await files(page).getByRole("button", { name: "Open Bins.txt" }).click();
  await expect(reader(page).getByText("The bins are full.")).toBeVisible();
});

test("the first Tab leads past a hundred files into the box", async ({ page, browserName }) => {
  const many = Array.from({ length: 100 }, (_, at) => ({ ...sample.files[1], id: `file-${at}` }));
  await openPiece(page, show, { props: { sample: { ...sample, files: many, turns: [] } } });
  const link = page.getByRole("link", { name: "Skip to your question" });
  // Safari's Tab passes by links unless one asks it not to.
  if (browserName === "webkit") await link.focus();
  else await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(box(page)).toBeFocused();
});
