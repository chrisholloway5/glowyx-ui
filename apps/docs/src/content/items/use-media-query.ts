import type { UseMediaQueryOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseMediaQueryOptions> = {
  server: {
    type: "boolean",
    default: "false",
    description: "The answer on a server and while a server-rendered page wakes up.",
  },
};

export default {
  kind: "hook",
  id: "use-media-query",
  title: "useMediaQuery",
  description: "Tells whether a CSS media query matches, and follows it while it changes.",
  category: "hooks",
  keywords: [
    "matchMedia",
    "breakpoint",
    "responsive",
    "is mobile",
    "screen size",
    "pointer coarse",
    "prefers-contrast",
    "print",
  ],
  imports: ["Input", "useMediaQuery"],
  usage: `export function SearchBox() {
  const wide = useMediaQuery("(min-width: 48rem)");

  return (
    <Input
      type="search"
      aria-label="Search the photos"
      placeholder={wide ? "Search by name, place or date" : "Search"}
    />
  );
}`,
  clientUsage: true,
  examples: ["use-media-query-basic", "use-media-query-tabs", "use-media-query-preferences"],
  exampleTitles: {
    "use-media-query-basic": "A dialog on a wide screen, a drawer on a narrow one",
    "use-media-query-tabs": "Tabs that stand beside their text when there is room",
    "use-media-query-preferences": "Live answers to six queries",
  },
  notes: [
    {
      id: "css-first",
      title: "CSS first",
      text: "To show, hide or arrange something by width, use classes such as `md:hidden` or `md:flex-row`: they are right in the first paint, and this hook can't be on a page that a server drew. Take the hook for what CSS can't do: another component, another prop, another number of rows to load.",
    },
    {
      id: "queries",
      title: "Queries people need",
      text: "Write what stands after `@media`, brackets included. Widths in `rem` also follow the text size that people set in their browser.",
      code: `useMediaQuery("(min-width: 48rem)");           // room for more, Tailwind's md
useMediaQuery("(orientation: portrait)");      // a phone held upright
useMediaQuery("(pointer: coarse)");            // a finger: larger handles
useMediaQuery("(hover: hover)");               // previews on hover make sense
useMediaQuery("(prefers-contrast: more)");     // stronger lines in a chart
useMediaQuery("(display-mode: standalone)");   // installed as an app
useMediaQuery("print");                        // on its way to paper`,
    },
    {
      id: "server",
      title: "On a server",
      text: "A server doesn't know the window, so the first HTML is drawn with `server`. In the browser React draws once more if the answer is another one. When most visitors have wide screens, pass `true`. Some browsers say in a header whether they are on a phone, which is a better guess:",
      code: `const phone = (await headers()).get("sec-ch-ua-mobile") === "?1";

// In the component:
const wide = useMediaQuery("(min-width: 48rem)", { server: !phone });`,
    },
    {
      id: "reduced-motion",
      title: "Reduced motion",
      text: "For `prefers-reduced-motion` there is `useReducedMotion`.",
    },
    {
      id: "never-matches",
      title: "When it never matches",
      text: "A query with a mistake in it is `false` for good. In development the console says so. In tests without `matchMedia`, as in jsdom, every answer is `false`.",
    },
  ],
  signature: "useMediaQuery(query: string, options?: UseMediaQueryOptions): boolean",
  parameters: {
    query: {
      type: "string",
      description: 'What stands after @media, such as "(min-width: 48rem)". It may change.',
    },
    "options.server": options.server,
  },
  returns: {
    type: "boolean",
    description:
      "Whether the query matches now. A component that mounts later has the right answer in its first render.",
  },
  accessibility:
    "Don't take content away from narrow screens: zoomed to 400%, a desktop is 320 px wide. And don't conclude too much: where `(hover: hover)` is false there may still be a mouse, and somebody with a coarse pointer may use a keyboard.",
} as const satisfies Item;
