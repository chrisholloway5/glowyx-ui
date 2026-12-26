import type { SmoothListItemOwnProps, SmoothListOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const list: PropDocs<SmoothListOwnProps> = {
  children: {
    type: "ReactNode",
    description:
      "SmoothListItems, or components of yours that draw one each. Their order and number are yours: change the array and render.",
  },
  variant: {
    type: '"fade" | "zoom"',
    default: '"fade"',
    description:
      "How items come and go: they fade, or they also grow from 96 % and shrink back to it.",
  },
  duration: {
    type: "number",
    default: "0.3",
    description: "Seconds that a change takes. 0 shows it at once.",
  },
  size: {
    type: "boolean",
    default: "false",
    description:
      "Whether items that change their width or their height glide to the new size as well.",
  },
  animate: {
    type: "boolean",
    default: "true",
    description: "false shows a change at once, such as the first answer of a server.",
  },
  empty: {
    type: "ReactNode",
    description:
      "What stands in the list when it has no items: an <li> in a ul. It comes once the last item has faded.",
  },
  onSettled: {
    type: "() => void",
    description: "Called when all is at rest after a change, at once where nothing moves.",
  },
};

const item: PropDocs<SmoothListItemOwnProps> = {
  value: {
    type: "string | number",
    default: "its key",
    description: "Names it for good: an id, and never its place in the list.",
  },
};

export default {
  kind: "effect",
  id: "smooth-list",
  title: "Smooth List",
  description:
    "A list or grid whose items glide to their new places when it is sorted or filtered.",
  category: "interactive-effects",
  keywords: [
    "sort animation",
    "filter animation",
    "animated grid",
    "FLIP animation",
    "exit animation",
    "reorder",
    "layout animation",
    "masonry filter",
  ],
  imports: ["Button", "SmoothList", "SmoothListItem"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `export function Trees() {
  const [trees, setTrees] = useState(["Oak", "Elm", "Ash"]);

  return (
    <>
      <Button onClick={() => setTrees([...trees].reverse())}>Turn round</Button>
      <SmoothList>
        {trees.map((tree) => (
          <SmoothListItem key={tree}>{tree}</SmoothListItem>
        ))}
      </SmoothList>
    </>
  );
}`,
  clientUsage: true,
  examples: [
    "smooth-list-filter",
    "smooth-list-sort",
    "smooth-list-add-and-remove",
    "smooth-list-wrap",
  ],
  exampleTitles: {
    "smooth-list-filter": "Projects of one kind",
    "smooth-list-sort": "Sorted by date or by name",
    "smooth-list-add-and-remove": "Tasks that are ticked off",
    "smooth-list-wrap": "Words that wrap",
  },
  notes: [
    {
      id: "items",
      title: "What an item is",
      text: "Give each item a `key` that names the thing, or a `value` that does: an id, never its place. A component of yours may draw the item. Classes for the list or the grid go on `SmoothList`, so any layout works that places its items one after the other. Use `gap` for the room between them and not margins on all but the last: an item that leaves is still in the list until it has faded. Rows of a table can't leave this way.",
      code: '<SmoothList className="grid grid-cols-3 gap-4">\n  {projects.map((project) => (\n    <ProjectCard key={project.id} project={project} />\n  ))}\n</SmoothList>\n\nfunction ProjectCard({ project }) {\n  return <SmoothListItem className="rounded-xl border p-4">{project.name}</SmoothListItem>;\n}',
    },
    {
      id: "which-list",
      title: "Which list to take",
      text: "This one is for changes that people ask for: another order, another filter, one thing more or less. For letting them drag things into an order there is `SortableList`. For news that arrives by itself at the top there is `AnimatedList`.",
    },
    {
      id: "many",
      title: "Many items",
      text: "With more than 200 items, before the change or after it, the change is simply there: that many moving things show nobody what went where. Items far outside the window don't glide either.",
    },
    {
      id: "say-it",
      title: "Say how many are left",
      text: 'Gliding says nothing to people who don\'t see it. After a filter, write the number of results into an element with `role="status"`, as the first example does.',
    },
  ],
  props: [
    {
      component: "SmoothList",
      rows: list,
      inherits: { ...renderNote("ol"), text: "Also takes any ul attribute. More on render in" },
    },
    {
      component: "SmoothListItem",
      rows: item,
      inherits: { ...renderNote("div"), text: "Also takes any li attribute. More on render in" },
    },
  ],
  size: {
    limit: 3_200,
    why: "Items that come, go, turn round and glide are one change, and the focus has to go on with them, also out of a menu.",
  },
  // It is a list that looks like yours. What the two variants differ in shows only while an item comes or goes.
  variants: null,
  accessibility:
    "An ordinary list, whose order in the page is the new one from the start, so keys and screen readers are never behind the picture. An item that leaves can't be pressed or reached any more. The focus stays on the item that had it, wherever that goes. When that item leaves, the focus goes to the same button of the next one, or to the list, also when a menu of the item took it out.",
  motion:
    "All items are measured in one read before the change and one after it, and then moved by the browser with `translate`, `scale` and `opacity` alone. A change in mid-flight goes on from what is on the screen. With reduced motion everything is in its place at once.",
} as const satisfies Item;
