import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "report-page",
  category: "app-templates",
  family: "work-reports",
  title: "Report Page",
  description:
    "The report on a quarter: key figures, charts, tables and the words between them, to read on the page, to print and to send on.",
  keywords: [
    "report",
    "quarterly report",
    "monthly report",
    "business review",
    "kpi",
    "print",
    "pdf",
    "charts",
    "analytics",
    "statement",
  ],
  makeItYours: [
    {
      text: "Pass `server`. `open` answers with the report of a period, or says why there is none: `unknown`, `later`, `making` or `denied`. One that is being made is asked for again every ten seconds. `weeks` gives the rows of one chart, so a chart that fails leaves the rest standing. A report that brings its rows along, in `weeks`, isn't asked for them.",
      code: `const server = {
  open: (period, { signal }) => get(\`/api/reports/\${period}\`, signal),
  weeks: (period, chart, { version, signal }) =>
    get(\`/api/reports/\${period}/\${chart}?version=\${version}\`, signal),
};`,
    },
    {
      text: "The first sentence of each chapter is made of the same figures as its chart or table, by the functions in `report-page-data.tsx`. What somebody has written about them comes with the report, in `words`.",
    },
    {
      text: "What your server leaves out isn't there: without `income` and `costs` there is no chapter on money, no such figure on top and no file. Leave out what `words` says about it too.",
    },
    {
      text: "The period stands in the address. Pass the query your server has as `address` and the report with its `weeks` as `first`, then it is complete before its script runs. The copied link always names its period, so it leads to this report next year too.",
    },
    {
      text: "Print prints the report alone, on white. Its long table repeats its head on every page, and the last line of the head says where the report stands online.",
    },
  ],
  accessibility:
    "The report is an article with a heading for each chapter and a list of them that marks the one being read. The sentence before each chart says what it shows, and its rows stand in a hidden table. A newer version is offered and never put in the place of what somebody reads.",
  motion: "The charts glide to new values. With reduced motion they stand still.",
} as const satisfies Item;
