import { chartColoursCode } from "./components";
import type { BlockDoc } from "./types";

/** Every block, in the order the sidebar lists them. */
export const blockDocs: BlockDoc[] = [
  {
    slug: "analytics-dashboard",
    title: "Analytics dashboard",
    description:
      "A sales dashboard you install and make your own: key numbers, charts, a target and recent orders, built from Glowyx's charts and components.",
    category: "charts",
    registryName: "analytics-dashboard",
    files: ["analytics-dashboard.tsx", "analytics-dashboard-data.ts"],
    usage: `import { AnalyticsDashboard } from "@/components/analytics-dashboard/analytics-dashboard";

export default function Page() {
  return (
    <main>
      <AnalyticsDashboard />
    </main>
  );
}`,
    builtWith: [
      { region: "Head", components: ["toggle-group", "toggle"] },
      { region: "Key numbers", components: ["card", "sparkline", "badge"] },
      {
        region: "Revenue",
        components: ["card", "toggle-group", "toggle", "line-chart", "table", "scroll-area"],
      },
      { region: "Sales by channel", components: ["card", "donut-chart"] },
      { region: "New and returning customers", components: ["card", "bar-chart"] },
      { region: "Top products", components: ["card", "bar-chart"] },
      { region: "Target", components: ["card", "progress"] },
      { region: "Recent orders", components: ["card", "table", "avatar", "badge"] },
    ],
    makeItYours: [
      {
        text: "The numbers live in `analytics-dashboard-data.ts`: `periods` holds one set of rows per period, and `recentOrders` the orders. Replace them with your own, in the same shape.",
      },
      {
        text: "Every total, change, sparkline and chart description is computed from those rows. Keep each period's channel sales adding up to its revenue, so that the two totals agree.",
      },
      { text: "The locale and currency are set once, at the top of the data file." },
      {
        text: "The dashboard imports `periods` and `recentOrders` from that file, so it has no prop for data yet. To show numbers from an API or a database, make them props of the same types, in place of the two imports, and pass `recentOrders` on to `OrdersCard`:",
        code: `export interface AnalyticsDashboardProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  periods: Record<PeriodKey, PeriodData>;
  recentOrders: readonly OrderRow[];
}`,
      },
      {
        text: "While your data loads, show Skeletons in the shape of the cards in the dashboard's place:",
        code: '<Skeleton className="h-56 w-full rounded-xl" />',
      },
      { text: 'A period with no data shows each chart\'s `emptyLabel`, "No data" by default.' },
      {
        text: "The charts take their colours from `--chart-1` to `--chart-5`. If your app already defines them, the CLI keeps yours. shadcn/ui's default chart colours are greys, and some are too faint for charts: put these in their place, or check each of yours at 3:1 against your cards. The charts need whole colours, such as `hsl(12 76% 61%)`, in these variables and in `--muted-foreground`, which draws the period before. A theme that came from Tailwind CSS v3 may hold bare numbers, such as `12 76% 61%`, which leave the charts without colours: move `hsl()` from `@theme` into the variables.",
        code: chartColoursCode,
        lang: "css",
      },
    ],
    keyboard: [
      {
        keys: "Tab",
        action:
          "Moves through the period switch, the revenue view switch, the revenue chart or table, the customers chart and the orders table. A table is a stop only while it scrolls, and the arrow keys scroll it.",
      },
      {
        keys: "Arrow Left or Arrow Right",
        action: "Moves between a switch's options, or a chart's points.",
      },
      {
        keys: "Home or End",
        action: "Moves to a switch's first or last option, or a chart's first or last point.",
      },
      { keys: "Page Up or Page Down", action: "Jumps a tenth of a chart's points." },
      { keys: "Enter or Space", action: "Chooses the focused option." },
      { keys: "Escape", action: "Hides a chart's tooltip." },
    ],
    accessibility:
      "The dashboard has one h1, and an h2 for each card. The key numbers are a description list, so each reads as its name, value and change, such as \"Revenue: $48,920, +12.4% vs the previous 30 days\". The root adds no landmark of its own, so it sits inside your page's main. Each chart is named by its card's title and described from the data, and every status and change is stated in words. The subtitle is a live region, so a screen reader hears the new period. When the orders table doesn't fit, as on a very small screen or with large text, it scrolls inside its container, which then joins the Tab order.",
    motion:
      "The bars, the donut and the target change over 150 ms when the period changes, and at once with reduced motion. The lines always change at once.",
  },
];
