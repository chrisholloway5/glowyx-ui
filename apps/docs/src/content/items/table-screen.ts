import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "table-screen",
  category: "app-templates",
  family: "work-tables",
  title: "Table Screen",
  description:
    "A page for a long list from your server: search, filters, saved views, columns, and a change to many at once.",
  keywords: [
    "data table",
    "admin panel",
    "list page",
    "saved views",
    "server side",
    "bulk actions",
    "filters",
    "crud",
  ],
  makeItYours: [
    {
      text: "Pass `server`. `find` gets the search, the filters, the sorting and the page, and answers with the rows of that page and how many match. `table-screen-sample.ts` shows what yours has to do with them. What isn't there takes its button away: without `change` nothing can be ticked, and without `all` there is no Export.",
      code: `const server = {
  async find(query, { signal }) {
    const body = JSON.stringify(query);
    const answer = await fetch("/api/deliveries/find", { method: "POST", body, signal });
    if (!answer.ok) throw new Error("No list");
    return answer.json(); // { rows, count, views, counts }
  },
  async change(target, change) {
    const body = JSON.stringify({ target, change });
    const answer = await fetch("/api/deliveries/change", { method: "POST", body });
    if (answer.status === 409) throw new Error(await answer.text());
    if (!answer.ok) throw new TypeError();
    const { done, failed, token } = await answer.json();
    return { done, failed, undo: () => takeBack(token) };
  },
};`,
    },
    {
      text: "`change` gets the ids of the rows with the `versions` that people have seen, or for all that match the query and the `count` they agreed to. Refuse a row whose version is a newer one, and the whole change when more match by then. The message of `{ ok: false, message }` or of an `Error` is shown word for word, so say in it that nothing was changed. After any other failure the section says that it isn't known, and loads the list again.",
    },
    {
      text: "The search, the filters, the sorting, the page, the columns and the view stand in the address. Pass what your server has of it as `address`, with the rows for it as `first`, and they are there without the script. A router that keeps the address itself gets it through `navigate`.",
      code: `export default async function Page({ searchParams }) {
  const address = await searchParams;
  return <Deliveries address={address} first={await firstPage(address)} />;
}`,
    },
    {
      text: "`withheld` names the columns that somebody may not see. They are in no menu, filter, address, view or file. Your server has to leave them out of its answers too: what the browser gets, people can read.",
    },
    {
      text: "For a change to several fields at once add Bulk Change: `renderChange` puts Change… into the bar and gets what is ticked, by ids or as all that match.",
      code: `renderChange={({ target, count, rows }, done) => (
  <BulkChange
    open
    onOpenChange={(open) => !open && done(true)}
    title={\`Change \${count} deliveries\`}
    records={rows.map(toRecord)}
    fields={fields}
    onChange={(ids, changes) =>
      post("/api/deliveries/edit", { ids, versions: target.versions, changes })
    }
    matching={"query" in target ? matchingOf(target) : undefined}
  />
)}`,
    },
    {
      text: "The columns are in `table-screen-columns.tsx`, the views and all words in `table-screen-data.tsx`. The browser keeps the views that somebody adds; to have them on every device, give `useSavedViews` a `store` of yours.",
    },
  ],
  keyboard: [
    {
      keys: "Tab",
      action: "Goes through the tools, the headers and each row: its box, its link, its menu.",
    },
    { keys: "Enter", action: "On a header sorts by it, and with Shift adds it to the others." },
    {
      keys: "Space",
      action: "Ticks a row. With Shift it ticks all from the last one to this one.",
    },
  ],
  accessibility:
    "A region named by its title. A new search, sorting and page is said aloud, and so is what became of a change. That message stays with its Undo until somebody closes it, and it gets the focus when the row that had it is gone. Late deliveries say so in words, not only in red.",
  motion: "The bar for the ticked rows slides in. With reduced motion it is just there.",
} as const satisfies Item;
