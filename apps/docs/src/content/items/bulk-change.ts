import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "bulk-change",
  category: "app-templates",
  family: "work-tables",
  title: "Bulk Change",
  description: "Changes some fields of many records at once, with a look at the result before.",
  keywords: ["bulk edit", "mass update", "selection", "table", "tags", "undo", "dialog"],
  makeItYours: [
    {
      text: "Pass the records that are picked in your table, and in `fields` what can be changed: one of some options, or tags. Only what somebody picks here is changed. An empty value is never taken for emptying a field: that is a choice of its own, for fields with `clearable`.",
      code: `<BulkChange
  title={\`Change \${picked.length} articles\`}
  summary={\`\${picked.length} articles picked\`}
  records={picked}
  fields={fields}
  onChange={change}
  onUndo={undo}
/>`,
    },
    {
      text: "A record with `locked` is listed with its reason and left as it is.",
    },
    {
      text: "`onChange` gets the ids and the changes. Send them in parts, tell `onProgress` how many are done, and begin no further part once `signal` is aborted. Answer with those that are changed and those that were refused. They can be tried again alone, and so can those that you name in neither list. When nothing went through, reject with an Error or answer `{ ok: false, message }`.",
      code: `async function change(ids, changes, { signal, onProgress }) {
  const done = [];
  const failed = [];
  for (let at = 0; at < ids.length && !signal.aborted; at += 50) {
    const body = JSON.stringify({ ids: ids.slice(at, at + 50), changes });
    const answer = await fetch("/api/articles/change", { method: "POST", body }).catch(() => null);
    // What is done so far is changed, whatever becomes of the rest.
    if (!answer?.ok) break;
    const part = await answer.json();
    done.push(...part.done);
    failed.push(...part.failed);
    onProgress(done.length + failed.length);
  }
  return { done, failed };
}`,
    },
    {
      text: "`onUndo` gets the values before and after. `undoTo` in `bulk-change-apply.ts` runs on your server too: it puts the old value back only where the new one still stands, so that what a colleague has changed since stays. The values before are those that the dialog was opened with: if your server keeps what it overwrites, let it put that back. Without `onUndo` there is no Undo.",
    },
  ],
  keyboard: [
    { keys: "Enter", action: "On a field opens its choices, and takes the one that is marked." },
    { keys: "Backspace", action: "In the empty field of tags goes to the last one." },
    { keys: "Escape", action: "Closes the dialog, but not while the change runs." },
  ],
  accessibility:
    "A modal dialog, which on a phone comes from below. Each change is a group named by what it does, such as Tags, add, Summer. Before and after is a table whose first column names each record. How many change is a status that is said when it becomes another. While it runs the focus is on Stop, and afterwards on the title that says what was done.",
  motion: "None of its own. The dialog opens as everywhere else.",
} as const satisfies Item;
