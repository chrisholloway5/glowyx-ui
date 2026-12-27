import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "dashboard-filter-bar",
  title: "Dashboard filter bar",
  description: "Period, comparison and filters for a whole page, with what is chosen in sight.",
  category: "app-templates",
  family: "dashboard-basics",
  keywords: [
    "global filters",
    "date range and comparison",
    "saved views",
    "filter sheet",
    "dashboard header",
  ],
  makeItYours: [
    {
      text: "Give it your `useDashboardState`, so that the filters stand in the address, and your fields. The page below is your `children`; without it the sample orders are counted.",
      code: "const state = useDashboardState({ fields, initial });\n\n<DashboardFilterBar state={state} fields={fields} matches={data?.total} pending={isLoading}>\n  <SalesCards period={state.period} filters={state.filters} />\n</DashboardFilterBar>;",
    },
    {
      text: "Pass `pending` while your figures load. Until then the bar leaves out the number of results, as the old one would stand beside the new filters.",
    },
    {
      text: "`views` are queries with a name. With `onSaveView(name, query, view)` people can update the one that they changed, or save the page as a new one, for which `view` is missing. Answer `{ ok: false, message }` to refuse it with a reason. Keep them on your server.",
    },
    {
      text: "A card that can't follow a filter should say so in its own head, as Items in stock does in the sample. Otherwise its figure reads as filtered.",
    },
    {
      text: "The fields are those of a Filter Bar. Each has one filter: the newest wins. It isn't for the rows of one table; a table has its own filters.",
    },
  ],
  accessibility:
    "The controls are a search landmark called Filter this page. Each change is said once, with the number of results when it is there. A chip that is removed hands the focus to the next one, and a button that goes with what it did hands it to the list of views. On a narrow page the filters are in a sheet, which gives the focus back to its button. The chips and the date picker come after the page, so that it loads lighter.",
} as const satisfies Item;
