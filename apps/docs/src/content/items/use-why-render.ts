import type { UseWhyRenderOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseWhyRenderOptions> = {
  log: {
    type: "(line: string, changes: readonly WhyRenderChange[]) => void",
    default: "console.info",
    description:
      "Gets each line, and the changes in it one by one, each with a name, a text and a kind: changed, same or unknown. With one of your own the hook works in production too.",
  },
};

export default {
  kind: "hook",
  id: "use-why-render",
  title: "useWhyRender",
  description: "Writes to the console which prop or state made a component render, in development.",
  category: "hooks",
  keywords: [
    "why did you render",
    "re-render",
    "performance",
    "debug",
    "memo",
    "useMemo",
    "changed props",
  ],
  imports: ["useWhyRender"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `export function Row(props: { title: string; onOpen: () => void }) {
  const [open, setOpen] = useState(false);
  useWhyRender("Row", { ...props, open });

  return <button type="button" onClick={() => setOpen(!open)}>{props.title}</button>;
}`,
  clientUsage: true,
  examples: ["use-why-render-basic"],
  exampleTitles: { "use-why-render-basic": "Why does this row render?" },
  notes: [
    {
      id: "reading",
      title: "How to read a line",
      text: "Each line has the number of the render and what changed, from what to what. In an object it names the place that differs, such as `user.address.city`.",
      code: `Row, render 2: title "Leek soup" → "Leek and potato soup"
Row, render 3: tags new object, same content; onOpen new function, same code
Row, render 4: nothing you named has changed, so it was other state, a context or the parent`,
    },
    {
      id: "cure",
      title: "New, but the same inside",
      text: "These are the renders that `memo` could have saved. Keep an object with `useMemo`, or move it out of the component, and keep a function with `useStableCallback`. Without `memo` around the component it renders with its parent anyway.",
    },
    {
      id: "limits",
      title: "How far it looks",
      text: "It compares four levels deep and 500 entries of each value, so that a long list doesn't hold up the page. Beyond that it says that the value is too large to compare. Two objects of a class of your own count as different.",
    },
    {
      id: "when",
      title: "What isn't there",
      text: "It writes once React has put the render on the page. So a render that was thrown away has no line, nor has the second one of StrictMode, nor a component that the React Compiler skipped.",
    },
    {
      id: "secrets",
      title: "Passwords and tokens",
      text: "Values whose name looks secret, such as `password` or `accessToken`, are written as dots. One with a harmless name isn't noticed. Take the hook out again before you share the code.",
    },
    {
      id: "own-log",
      title: "A log that sets state",
      text: "If your `log` sets the state of a parent, that renders the component again, which writes again. Put `memo` between the two, as the example does.",
    },
  ],
  signature:
    "useWhyRender(name: string, values: Readonly<Record<string, unknown>>, options?: UseWhyRenderOptions): void",
  parameters: {
    name: {
      type: "string",
      description: "What to call the component. With many of them, put the id in it as well.",
    },
    values: {
      type: "Readonly<Record<string, unknown>>",
      description: "Its props, and whatever state and context you want to know about.",
    },
    "options.log": options.log,
  },
  returns: {
    type: "void",
    description: "Nothing. In production it writes nothing either, unless you pass a log.",
  },
  size: {
    limit: 2000,
    why: "It compares two values of any kind part by part, safely round circles, and puts the difference into words. It is for development and isn't meant to stay in an app.",
  },
} as const satisfies Item;
