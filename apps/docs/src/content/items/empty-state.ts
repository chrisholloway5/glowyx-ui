import type { EmptyStateMediaOwnProps, EmptyStateOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const emptyStateProps: PropDocs<EmptyStateOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The text, the picture and the room around them: sm for a menu, a panel or a small card, lg for a whole page. Without a height of its own it is at least 12rem high, 20rem as lg, and as high as its content as sm.",
  },
  variant: {
    type: '"plain" | "card" | "dashed"',
    default: '"plain"',
    description:
      "plain stands in something that has a frame, card is a card of its own, and dashed marks a place that waits to be filled.",
  },
  layout: {
    type: '"stacked" | "inline"',
    default: '"stacked"',
    description: "Centred, or with the picture beside the text, which is lower.",
  },
  live: {
    type: "boolean",
    default: "false",
    description:
      "Has a screen reader read the title and the description when they appear, and once after each change. For the result of a search or a filter.",
  },
};

const mediaProps: PropDocs<EmptyStateMediaOwnProps> = {
  variant: {
    type: '"chip" | "glow" | "bare"',
    default: '"chip"',
    description:
      "chip puts an icon on a round grey surface, glow adds a still, soft light behind it, and bare leaves a picture as it is.",
  },
};

export default {
  kind: "component",
  id: "empty-state",
  title: "Empty State",
  description: "What stands in a list, table or page with nothing in it yet, and what to do.",
  category: "feedback",
  keywords: [
    "no data",
    "no results",
    "blank slate",
    "nothing found",
    "placeholder",
    "zero state",
    "no access",
  ],
  imports: [
    "Button",
    "EmptyState",
    "EmptyStateActions",
    "EmptyStateDescription",
    "EmptyStateMedia",
    "EmptyStateTitle",
  ],
  usageImports: [{ from: "lucide-react", names: ["FolderPlus"] }],
  usage:
    "export function NoProjects() {\n  return (\n    <EmptyState>\n      <EmptyStateMedia>\n        <FolderPlus />\n      </EmptyStateMedia>\n      <EmptyStateTitle>No projects yet</EmptyStateTitle>\n      <EmptyStateDescription>They will be listed here.</EmptyStateDescription>\n      <EmptyStateActions>\n        <Button>New project</Button>\n      </EmptyStateActions>\n    </EmptyState>\n  );\n}",
  examples: [
    "empty-state-basic",
    "empty-state-no-results",
    "empty-state-in-a-table",
    "empty-state-no-access",
    "empty-state-inline",
    "empty-state-avatars",
  ],
  exampleTitles: {
    "empty-state-no-results": "Nothing found",
    "empty-state-in-a-table": "In a table",
    "empty-state-no-access": "No access",
    "empty-state-inline": "In a side panel",
    "empty-state-avatars": "Invite people",
  },
  notes: [
    {
      id: "words",
      title: "What to write",
      text: "Three cases look alike and need different words. Nothing yet: say what will stand here, and offer the step that puts the first thing in. Nothing found: repeat what was searched for, and offer a way to take the search or the filter back. No access: say that there is something, and who can open it. The title names what is missing; “Oops” and “No data” help nobody.",
    },
    {
      id: "height",
      title: "How high it is",
      text: "It fills the width it has. In a flex column it also takes the height that is left and stands in the middle of it. Anywhere else, give it a height, such as `h-full` in a box that has one. All parts may be left out, and leave no gap.",
    },
    {
      id: "table",
      title: "In tables and popups",
      text: "In a table it stands in one cell across all columns, with `colSpan`: straight inside the `TableBody` it would break the table. A Combobox has `ComboboxEmpty` for this.",
    },
    {
      id: "live",
      title: "After a search",
      text: "Set `live` where it appears because of something people did, as they type or filter. The words are said once they pause. Leave it out where the page opens empty, or a screen reader begins with it. Nothing moves when it appears: a picture that jumps in at every key is a nuisance.",
    },
    {
      id: "heading",
      title: "The level of the title",
      text: "The title is an `h3`. Give it the level that fits the page:",
      code: "<EmptyStateTitle render={<h2 />}>No projects yet</EmptyStateTitle>",
    },
  ],
  props: [
    { component: "EmptyState", rows: emptyStateProps, inherits: partsNote },
    { component: "EmptyStateMedia", rows: mediaProps, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      variant: ["plain", "card", "dashed"],
      layout: ["stacked", "inline"],
      media: ["none", "chip", "glow", "bare"],
      size: ["sm", "md", "lg"],
    },
    except: [
      { when: { size: ["sm"], media: ["glow"] }, why: "A small one has no room for the light." },
      { when: { size: ["lg"], layout: ["inline"] }, why: "Inline is for places with little room." },
    ],
  },
  accessibility:
    "It has no live region unless you set live. Then the title and the description are said politely, once for each change. The picture is hidden from screen readers unless something in it has an alt text, a label or an aria-label. The actions come after the text in the reading order. When an action takes the empty state away, move the focus to what stands there now, as the search does above.",
  variables: [
    {
      name: "--glowyx-empty-state-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the `dashed` box.",
    },
    {
      name: "--glowyx-empty-state-pad",
      default: "1.5rem",
      description: "The space round all of it.",
    },
  ],
} as const satisfies Item;
