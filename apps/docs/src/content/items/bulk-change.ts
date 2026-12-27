import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "bulk-change",
  category: "app-templates",
  family: "work-tables",
  title: "Bulk Change",
  description: "Changes some fields of many records at once, with a look at the result before.",
  keywords: [
    "bulk edit",
    "mass update",
    "select all",
    "selection",
    "table",
    "tags",
    "undo",
    "dialog",
  ],
  picture: { press: "Change…" },
  makeItYours: [
    {
      text: "Pass the records picked in your table, and in `fields` what can be changed: one of some options, or tags. Only what somebody picks here is changed. An empty value never empties a field: that is a choice of its own, for fields with `clearable`. The dialog is fetched when somebody is about to open it.",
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
      text: "`onChange` gets the ids and the changes. Send them in parts, tell `onProgress` how many are done, and begin no further part once `signal` is aborted. Answer with those that are changed and those that were refused, such as deleted ones. These can be tried again alone, as can those that you name in neither list. When nothing went through, reject with an Error or answer `{ ok: false, message }`. The dialog waits as long as you do, so let each request end after a time. To keep what a colleague has changed since, send your versions along and refuse a newer one.",
      code: `async function change(ids, changes, { signal, onProgress }) {
  const done = [];
  const failed = [];
  for (let at = 0; at < ids.length && !signal.aborted; at += 50) {
    const part = ids.slice(at, at + 50);
    const answer = await post("/api/articles/change", { ids: part, changes }).catch(() => null);
    if (!answer) {
      // Perhaps changed. In both lists they are tried again, and undone as well.
      done.push(...part);
      failed.push(...part.map((id) => ({ id, reason: "No answer: perhaps changed." })));
      break;
    }
    done.push(...answer.done);
    failed.push(...answer.failed);
    onProgress(done.length + failed.length);
  }
  return { done, failed };
}`,
    },
    {
      text: "For all that match a search pass `matching` with their number. `records` are then a few to look at, such as those on the page. Your server counts what the choices would do, and again after the press: when more would change by then, somebody has to press once more. `count` is the number they agreed to: refuse the change when it is more as you begin. Only the numbers are compared: one record may have gone and another have come. If it has to be the very same ones, let `onCount` keep their list. To stop, tell your server: a request that is cut off may go on there, and its way back is lost.",
      code: `<BulkChange
  open={open}
  onOpenChange={setOpen}
  title="Change all 9,140 articles that match"
  records={rowsOnThisPage}
  matching={{
    count: 9140,
    onCount: (changes, { signal }) => post("/api/articles/count", { query, changes }, signal),
    onChange: async (changes, { count, signal }) => {
      const { job } = await post("/api/articles/change", { query, changes, count });
      const stop = () => post("/api/jobs/stop", { job });
      if (signal.aborted) stop();
      signal.addEventListener("abort", stop);
      const { done, failed } = await post("/api/jobs/wait", { job });
      return { done, failed, undo: () => post("/api/jobs/undo", { job }) };
    },
  }}
/>`,
    },
    {
      text: "For the picked records `onCount` does the same: without it the number is that of the values your page has, and only those are sent that would change by them. With `open` the page has a button of its own, and only the dialog is drawn. So it stands behind Change… in Table Screen.",
    },
    {
      text: "`onUndo` gets the values before and after. `undoTo` in `bulk-change-apply.ts` runs on your server too: it puts the old value back only where the new one still stands, so a colleague's later change stays. The old values are those the dialog was opened with: if your server keeps what it overwrites, let it put that back. For all that match it has to, as the page never had them. Answer with all that have their old values again, also when asked twice. Without `onUndo` there is no Undo, and none once the dialog is closed.",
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
