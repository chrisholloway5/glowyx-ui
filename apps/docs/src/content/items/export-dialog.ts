import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "export-dialog",
  category: "app-templates",
  family: "work-tables",
  title: "Export Dialog",
  description: "Which rows, which columns and in what form: a file that arrives as expected.",
  keywords: ["export", "csv", "json", "download", "spreadsheet", "columns", "dialog"],
  picture: { press: "Export…" },
  makeItYours: [
    {
      text: "The rows people can choose from, the columns and the saved forms are in the data file. Give each choice of rows the number that your server counts. A column that somebody may not export gets its reason in `locked`: it is listed with it and never in the file. The dialog is fetched when somebody is about to open it, so the page with your table doesn't carry it.",
    },
    {
      text: "`getRows` gives the rows, five for the look and all of them for the file. It gets only the name of the choice: what your table is filtered and sorted by has to go with it, or the file has other rows than the page. Pass `signal` on, so that Stop stops the request, and tell `onProgress` how many have arrived. The dialog says how many rows the file has, and when they are others than `count` said.",
      code: `// filter and ticked are those of your table: { place: "Lund", sort: "-day" } and ["L-2100"].
async function getRows(scope, { limit, signal, onProgress }) {
  const rows = [];
  while (rows.length < limit) {
    const query = new URLSearchParams({
      ...(scope === "matching" && filter),
      ...(scope === "chosen" && { ids: ticked.join() }),
      from: String(rows.length),
      limit: String(limit - rows.length),
    });
    const answer = await fetch(\`/api/deliveries?\${query}\`, { signal });
    if (!answer.ok) throw new Error("No answer");
    const part = await answer.json();
    if (part.length === 0) break;
    rows.push(...part);
    onProgress?.(rows.length);
  }
  return rows;
}`,
    },
    {
      text: "With `onAsk` a file of more than `atOnce` rows is made on your server. The function in `export-dialog-file.ts` runs there as well, so that both files are the same.",
      code: "<ExportDialog getRows={getRows} onAsk={askForFile} atOnce={5000} />",
    },
    {
      text: "`onRemember` keeps the columns, their order and the kind of file under a name. Put it into `forms`, in the place of one with the same name. Without it there is no button for that.",
    },
    {
      text: "A file for spreadsheets is written for the region in `locale`, with the times of `timeZone`. Pass those of the person who exports. A text of digits, such as a long number or `1-2`, gets a tab before it there, as a spreadsheet would make another number or a day of it.",
      code: '<ExportDialog locale="de-DE" timeZone="Europe/Berlin" getRows={getRows} />',
    },
  ],
  keyboard: [
    { keys: "Arrow up, Arrow down", action: "Choose the rows and the kind of file." },
    {
      keys: "Space",
      action: "On a column ticks it. On its handle opens a menu with the places it can go to.",
    },
    { keys: "Alt + Arrow up, Alt + Arrow down", action: "On a column's handle move it at once." },
    { keys: "Escape", action: "Closes the dialog, and stops a file that is being made." },
  ],
  accessibility:
    "A modal dialog, which on a phone comes from below. The rows and the kind of file are radio groups, and the columns are checkboxes in a list that can be put in order with the keyboard too. The first lines stand in a region with a name. While the file is made the focus is on Stop, and afterwards on Download again, with the name of the file said.",
  motion: "None of its own. The dialog and the list of the columns open as everywhere else.",
} as const satisfies Item;
