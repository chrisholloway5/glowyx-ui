import type { UseBreakpointOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseBreakpointOptions> = {
  breakpoints: {
    type: "Readonly<Record<string, string>>",
    default: "breakpoints",
    description:
      "The widths of your theme by name, in rem, em or px and in any order. Their names become the type of the answer.",
  },
  server: {
    type: 'Breakpoint | "base"',
    default: '"base"',
    description: "The answer on a server and while its page is hydrated.",
  },
};

export default {
  kind: "hook",
  id: "use-breakpoint",
  title: "useBreakpoint",
  description:
    "Tells which of Tailwind's widths the window has reached, or picks a value by width.",
  category: "hooks",
  keywords: ["responsive", "media query", "window width", "screen size", "useBreakpointValue"],
  imports: ["useBreakpointValue"],
  usageImports: [{ from: "react", names: ["type ReactNode"] }],
  usage: `export function Slides({ slides }: { slides: ReactNode[] }) {
  const visible = useBreakpointValue({ base: 1, md: 2, xl: 4 });

  return <div className="flex">{slides.slice(0, visible)}</div>;
}`,
  clientUsage: true,
  examples: ["use-breakpoint-basic", "use-breakpoint-value", "use-breakpoint-custom"],
  exampleTitles: {
    "use-breakpoint-basic": "The name of the present width",
    "use-breakpoint-value": "A number for each width",
    "use-breakpoint-custom": "Widths of your own theme",
  },
  notes: [
    {
      id: "classes-first",
      title: "Classes first",
      text: "To show, hide or lay out something by width, take Tailwind's classes, such as `md:grid-cols-2`. They are right before a script runs, and a page from a server doesn't move. This hook is for numbers and props that CSS can't take: how many slides to load, or the columns of a virtual grid.",
    },
    {
      id: "value",
      title: "useBreakpointValue",
      text: "`useBreakpointValue(values, options)` gives the value of the largest name reached that has one, so name only the widths where something changes. `base` is needed. `0`, `false` and `null` are values, and only `undefined` is a gap. It takes the same options.",
      code: "const columns = useBreakpointValue({ base: 1, md: 2, xl: 4 });",
    },
    {
      id: "own-widths",
      title: "Widths of your own",
      text: "`breakpoints` holds Tailwind's defaults: `sm` 40rem, `md` 48rem, `lg` 64rem, `xl` 80rem and `2xl` 96rem. Tailwind leaves widths that no class uses out of the CSS, so the hook can't read them there. If your theme has others, pass them, and keep the unit: with px here and rem there, the two disagree for people who have set a larger font.",
      code: 'const breakpoints = { tablet: "37.5rem", desk: "75rem" };\n\nconst name = useBreakpoint({ breakpoints });',
    },
    {
      id: "server",
      title: "On a server",
      text: "A server doesn't know the window. It draws `server`, and the browser corrects it right after hydration, which can move the page. Choose the width that most of your visitors have.",
    },
    {
      id: "renders",
      title: "Few renders",
      text: "It asks one media query for each width and doesn't listen to `resize`: dragging the window's edge renders once for each width crossed.",
    },
  ],
  signature: "useBreakpoint(options?: UseBreakpointOptions): Breakpoint",
  parameters: {
    "options.breakpoints": options.breakpoints,
    "options.server": options.server,
  },
  returns: {
    type: '"base" | "sm" | "md" | "lg" | "xl" | "2xl"',
    description:
      'The largest width reached, or "base" below the smallest. With widths of your own, "base" or one of their names.',
  },
  accessibility:
    "Zooming in makes the window smaller: at 400% a desktop is 320 pixels wide. So the smallest layout must have everything too.",
} as const satisfies Item;
