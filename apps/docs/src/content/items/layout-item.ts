import type { Item } from "../item.ts";
import { layoutItemRows, valuesNote } from "../shared/layout.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";

export default {
  kind: "component",
  id: "layout-item",
  title: "Layout Item",
  description: "A child of Stack or Grid that hugs its content, fills the space or keeps a size.",
  category: "layout",
  keywords: ["flex item", "fill", "hug", "grow", "spacer", "span", "absolute", "overlay", "pin"],
  imports: ["Button", "Input", "LayoutItem", "Stack"],
  usage:
    'export function Search() {\n  return (\n    <Stack direction="row" gap={2}>\n      <LayoutItem width="fill" render={<Input type="search" aria-label="Search" />} />\n      <Button>Go</Button>\n    </Stack>\n  );\n}',
  examples: [
    "layout-item-basic",
    "layout-item-limits",
    "layout-item-shares",
    "layout-item-in-a-grid",
    "layout-item-placed",
  ],
  exampleTitles: {
    "layout-item-limits": "Between two limits",
    "layout-item-shares": "Two shares to one",
  },
  notes: [
    {
      id: "no-extra-element",
      title: "Without one more element",
      text: "Pass a component to `render`, and it gets the sizes itself: it has to pass `className` and `style` on, as every component here does. A Stack takes the same props, so a Stack in a Stack needs no Layout Item around it.",
      code: '<LayoutItem width="fill" render={<Card />}>\n  …\n</LayoutItem>\n\n<Stack width="fill">…</Stack>',
    },
    valuesNote,
    {
      id: "fill",
      title: "What fill means",
      text: "Along the run of its Stack, a child that fills shares the free room with the others that do. Across the run it takes all of it. The Stack tells its children which way it runs, so this holds at every width where the direction changes. It tells direct children only: with an element in between, or outside a Stack, `fill` is 100% of what is around it.",
    },
    {
      id: "placed",
      title: "On top of the others",
      text: "A child with `place` is pinned inside the nearest positioned element. A Stack becomes one as soon as a direct child has a place. Around it stands anything else? Give that element `position: relative`. Give the child a place in the code next to what it belongs to, because it is read out there.",
      code: '<div style={{ position: "relative" }}>\n  <img src="/lake.jpg" alt="A lake at dawn" />\n  <LayoutItem place="bottom-start" inset={3}>\n    Lake Bled\n  </LayoutItem>\n</div>',
    },
  ],
  props: [
    {
      component: "LayoutItem",
      rows: { ...layoutItemRows, render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      width: ["hug", "fill", "fixed"],
      height: ["hug", "fill", "fixed"],
      place: [
        "none",
        "top-start",
        "top",
        "top-end",
        "start",
        "center",
        "end",
        "bottom-start",
        "bottom",
        "bottom-end",
      ],
    },
    except: [
      {
        when: {
          width: ["fill"],
          place: [
            "top-start",
            "top",
            "top-end",
            "start",
            "center",
            "end",
            "bottom-start",
            "bottom",
            "bottom-end",
          ],
        },
        why: "What fills the width has no start, middle or end to stand at.",
      },
      {
        when: {
          height: ["fill"],
          place: [
            "top-start",
            "top",
            "top-end",
            "start",
            "center",
            "end",
            "bottom-start",
            "bottom",
            "bottom-end",
          ],
        },
        why: "What fills the height has no top, middle or bottom to stand at.",
      },
    ],
  },
  accessibility:
    "It has no role. A placed child keeps its place in the order of reading, so put it right after what it belongs to: a counter after its button's text. Sizes in quarter rems grow with the size of the text. A fixed height can cut text off at 200%: give a `minHeight` instead where there is text inside.",
} as const satisfies Item;
