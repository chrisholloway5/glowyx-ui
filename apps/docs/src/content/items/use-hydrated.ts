import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-hydrated",
  title: "useHydrated",
  description: "Tells whether React has taken over the page, for what only a browser knows.",
  category: "hooks",
  keywords: [
    "hydration mismatch",
    "is client",
    "is mounted",
    "client only",
    "no ssr",
    "time zone",
    "window is not defined",
  ],
  imports: ["Skeleton", "useHydrated"],
  usage: `export function TimeZone() {
  const hydrated = useHydrated();
  if (!hydrated) return <Skeleton className="h-5 w-28" />;
  return <p className="h-5">{Intl.DateTimeFormat().resolvedOptions().timeZone}</p>;
}`,
  clientUsage: true,
  examples: ["use-hydrated-basic", "use-hydrated-disabled"],
  exampleTitles: {
    "use-hydrated-basic": "The visitor's time zone",
    "use-hydrated-disabled": "A button that waits for its script",
  },
  notes: [
    {
      id: "small-parts",
      title: "Only the part that needs it",
      text: "Ask in the smallest component that shows something only a browser knows. Round a whole app it makes the server send an empty page: people wait longer, and search engines find nothing. Give the placeholder the size of what comes, so that nothing jumps.",
    },
    {
      id: "later",
      title: "Components that mount later",
      text: "What opens after a click gets `true` in its first render and never draws its placeholder. That is the difference to a state set in an effect, which draws every such component twice. In a part of the page inside `Suspense` that React hasn't reached yet, the answer is `false` until it does.",
    },
    {
      id: "instead",
      title: "When you don't need it",
      text: "Reading from the browser in an event or an effect needs no check: neither runs on a server. A choice of style by the size of the window belongs in CSS, which is right from the first paint.",
    },
  ],
  signature: "useHydrated(): boolean",
  parameters: {},
  returns: {
    type: "boolean",
    description:
      "false on a server and while a server-rendered page wakes up, true from then on. Always true in an app that has no server.",
  },
  accessibility:
    "A control that isn't ready yet is better disabled than missing: people see that it will be there, and the page around it doesn't move. `Skeleton` is hidden from screen readers, so say in words what is on its way if it takes long.",
} as const satisfies Item;
