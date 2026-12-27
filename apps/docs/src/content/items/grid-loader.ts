import type { GridLoaderOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { loaderColour, loaderRows, loaderStatus } from "../shared/loaders.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<GridLoaderOwnProps> = {
  pattern: {
    type: '"diagonal" | "spiral" | "center" | "rows" | "snake" | "shuffle"',
    default: '"diagonal"',
    description:
      "The order in which the squares light up. In shuffle three squares slide round the empty place of a grid of 2 by 2.",
  },
  columns: {
    type: "2 | 3 | 4 | 5",
    default: "3",
    description: "Columns, and as many rows. shuffle always has 2.",
  },
  shape: { type: '"square" | "dot"', default: '"square"', description: "The shape of a cell." },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "16, 24 or 40px. It grows with the reader's text.",
  },
  ...loaderRows,
};

export default {
  kind: "component",
  id: "grid-loader",
  title: "Grid Loader",
  description: "Small squares that light up in a pattern while work goes on.",
  category: "feedback",
  keywords: ["loading grid", "matrix", "squares", "dot matrix", "building", "processing", "busy"],
  imports: ["GridLoader"],
  usage: 'export function Building() {\n  return <GridLoader label="Building" />;\n}',
  examples: ["grid-loader-basic", "grid-loader-build", "grid-loader-finer"],
  exampleTitles: {
    "grid-loader-basic": "Six patterns",
    "grid-loader-build": "The step that is running",
    "grid-loader-finer": "Finer grids and dots",
  },
  notes: [loaderColour],
  props: [{ component: "GridLoader", rows, inherits: renderNote("span") }],
  variants: {
    axes: {
      pattern: ["diagonal", "spiral", "center", "rows", "snake", "shuffle"],
      columns: [2, 3, 4, 5],
      shape: ["square", "dot"],
      size: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { pattern: ["shuffle"], columns: [3, 4, 5] },
        why: "Three squares need a grid of 2 by 2 to slide in.",
      },
      {
        when: { pattern: ["snake"], columns: [2] },
        why: "Two rows to and fro are the way round, which is spiral.",
      },
    ],
  },
  accessibility: loaderStatus,
  motion:
    "A round takes 1.6 seconds, as long for 4 cells as for 25, and each cell fades softly, never on and off. It is CSS on transform and opacity alone, which goes on while the page's script is busy. With reduced motion the cells stand still in the strengths of the pattern.",
} as const satisfies Item;
