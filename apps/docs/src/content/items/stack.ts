import type { LayoutItemOwnProps, StackOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { layoutItemRows, valuesNote } from "../shared/layout.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const stackProps: PropDocs<Omit<StackOwnProps, keyof LayoutItemOwnProps>> = {
  direction: {
    type: 'Responsive<"row" | "column">',
    default: '"column"',
    description: "Which way the children run.",
  },
  gap: {
    type: "Responsive<number | string>",
    default: "4",
    description:
      'The least room between the children. With justify="between" the free room comes on top of it, so a full row still has it.',
  },
  rowGap: {
    type: "Responsive<number | string>",
    description: "The room between the lines of a row that wraps, where it differs from gap.",
  },
  align: {
    type: 'Responsive<"start" | "center" | "end" | "stretch" | "baseline">',
    default: '"stretch"',
    description:
      "Where the children stand across the run. In a column, stretch makes a button as wide as the column and start leaves it as wide as its label.",
  },
  justify: {
    type: 'Responsive<"start" | "center" | "end" | "between" | "around" | "evenly">',
    default: '"start"',
    description: "Where the children stand along the run, and how the free room is spread.",
  },
  wrap: {
    type: "Responsive<boolean>",
    default: "false",
    description: "Lets a row go on in a new line when it is full.",
  },
  padding: {
    type: "Responsive<number | string>",
    description: "The room inside the edges.",
  },
  paddingX: {
    type: "Responsive<number | string>",
    description: "The room inside the start and end edges, in place of padding.",
  },
  paddingY: {
    type: "Responsive<number | string>",
    description: "The room inside the top and bottom edges, in place of padding.",
  },
  divider: {
    type: "ReactNode",
    description:
      "Drawn between the children, and hidden from screen readers: true for a thin line, or anything of your own, such as a slash.",
  },
  overlap: {
    type: "Responsive<number | string>",
    description:
      "How far each child lies over the one before it. It takes the place of gap and divider.",
  },
  onTop: {
    type: '"first" | "last"',
    default: '"last"',
    description:
      'Which child lies on top with overlap. "first" sets a style on the children, so a component among them has to pass style on.',
  },
  reverse: {
    type: "boolean",
    default: "false",
    description:
      "Shows the children the other way round, for looks alone: screen readers and the Tab key keep the order in the code.",
  },
};

export default {
  kind: "component",
  id: "stack",
  title: "Stack",
  description: "Lines things up in a row or a column, with a gap, padding, alignment and wrapping.",
  category: "layout",
  keywords: [
    "flex",
    "flexbox",
    "row",
    "column",
    "auto layout",
    "hstack",
    "vstack",
    "gap",
    "spacing",
    "inline",
  ],
  imports: ["Button", "Stack"],
  usage:
    'export function Actions() {\n  return (\n    <Stack direction={{ base: "column", sm: "row" }} gap={2}>\n      <Button>Save</Button>\n      <Button variant="outline">Cancel</Button>\n    </Stack>\n  );\n}',
  examples: [
    "stack-basic",
    "stack-row-with-spread-gap",
    "stack-by-screen-width",
    "stack-fill-and-hug",
    "stack-dividers",
    "stack-overlay",
    "stack-overlap",
    "stack-in-a-panel",
  ],
  exampleTitles: {
    "stack-row-with-spread-gap": "At both ends of a row",
    "stack-overlay": "A badge in the corner",
    "stack-in-a-panel": "By the width of a panel",
  },
  notes: [
    valuesNote,
    {
      id: "classes",
      title: "Stack or classes",
      text: 'With Tailwind, a row that never changes needs no component: the classes below do the same as `<Stack direction="row" align="center" gap={2}>`. A Stack is worth it when a value comes from data or a setting, when the app has no Tailwind, when the direction changes with the width and a child has to fill in both, and for dividers and overlaps.',
      code: '<div className="flex items-center gap-2">…</div>',
    },
    {
      id: "containers",
      title: "By the width of a panel",
      text: 'With `respondTo="container"` the widths are those of the nearest container around the Stack. Make the element around it one, with the class `@container` or, without Tailwind, as below. The Stack itself can\'t be that container.',
      code: '<div style={{ containerType: "inline-size" }}>\n  <Stack respondTo="container" direction={{ base: "column", sm: "row" }}>\n    …\n  </Stack>\n</div>',
    },
    {
      id: "wrapped-lines",
      title: "Dividers in a row that wraps",
      text: "In a row with `wrap`, the thin line stands between two children of the same line only, never at the end of one. For that the Stack cuts off what is drawn before its start edge, so put padding on an element around it, not on the Stack. The line is each child's `::before` there: a child that cuts off what sticks out of it, such as an Avatar, needs an element around it. It works for rows that begin at the start edge. With any other `justify`, or with `reverse`, a line can also stand at the edge of a row, where nothing is beside it. A divider of your own, such as a dot, stays an element, and can end a line as a comma does.",
    },
    {
      id: "dividers-and-components",
      title: "Children that draw nothing",
      text: "A Stack leaves out `null` and `false`, but it can't look into a component: one that returns `null` still gets a divider. Decide outside it, with `{open && <Panel />}`.",
    },
  ],
  props: [
    {
      component: "Stack",
      rows: { ...stackProps, ...layoutItemRows, render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      direction: ["row", "column"],
      align: ["start", "center", "end", "stretch", "baseline"],
      justify: ["start", "center", "end", "between", "around", "evenly"],
      wrap: [false, true],
    },
    except: [
      {
        when: { direction: ["column"], wrap: [true] },
        why: "A column wraps only where its height is fixed, and then sideways.",
      },
      {
        when: { direction: ["column"], align: ["baseline"] },
        why: "Children below each other share no line of text.",
      },
    ],
  },
  accessibility:
    "A plain `div` without a role. Pass `render={<ul />}`, `<section />` or `<form />` where it is one: in a list, a divider is an `li` that screen readers skip. What people see runs in the order of the code, but for `reverse`: use that only where the order doesn't matter, or the Tab key jumps about (WCAG 1.3.2 and 2.4.3). In a pile, the child with the focus comes to the front. Start and end follow the direction of the text.",
} as const satisfies Item;
