import type { UseGridCellsOptions, UseGridCellsReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseGridCellsOptions> = {
  rowCount: {
    type: "number",
    description: "How many rows there are, without the header, and also those that aren't drawn.",
  },
  columnCount: { type: "number", description: "How many columns there are." },
  headerRow: {
    type: "boolean",
    default: "false",
    description:
      "Whether a header row belongs to the grid, as row -1. Up from the first row then reaches it.",
  },
  active: {
    type: "{ row: number; column: number }",
    description: "The cell that Tab reaches, when you hold it yourself.",
  },
  defaultActive: {
    type: "{ row: number; column: number }",
    default: "the first cell",
    description: "The cell that Tab reaches at first.",
  },
  onActiveChange: {
    type: "(active: CellPosition) => void",
    description: "Called when somebody goes to another cell.",
  },
  range: {
    type: "{ start: CellPosition; end: CellPosition } | null",
    description: "The marked cells, when you hold them yourself. null for none.",
  },
  defaultRange: {
    type: "{ start: CellPosition; end: CellPosition } | null",
    default: "null",
    description: "The cells that are marked at first.",
  },
  onRangeChange: {
    type: "(range: CellRange | null) => void",
    description: "Called when other cells are marked. start always has the lower numbers.",
  },
  selection: {
    type: '"none" | "cell" | "range"',
    default: '"none"',
    description:
      "What can be marked: nothing, the one cell that somebody is on, or a range by dragging and with Shift.",
  },
  pageRows: {
    type: "number",
    default: "10",
    description: "How many rows PageUp and PageDown go.",
  },
  onReveal: {
    type: "(cell: CellPosition) => void",
    description:
      "Called with a cell before it takes the focus from the keyboard. Scroll it into view where the browser can't, such as rows that aren't drawn yet. The focus waits for it.",
  },
  onEdit: {
    type: "(cell: CellPosition, firstKey?: string) => void",
    description:
      "Called when somebody wants to change a cell: by F2 or Enter, or by a letter, which then is firstKey.",
  },
};

const returned: PropDocs<UseGridCellsReturn> = {
  gridProps: {
    type: "GridCellsGridProps",
    description:
      'For the table or the element around all cells: role="grid", a ref and what listens to keys, focus and mouse.',
  },
  cellProps: {
    type: "(cell: CellPosition) => GridCellsCellProps",
    description:
      "For each cell, the header's with row -1: tabIndex, aria-selected, data-active and data-selected. No functions, so rows can be memoised.",
  },
  handleProps: {
    type: '(corner: "start" | "end") => GridCellsHandleProps',
    description: "For a round handle in the cell at each end of the range, for touch.",
  },
  active: {
    type: "CellPosition | null",
    description: "The cell that Tab reaches, inside the grid as it is now. null for an empty grid.",
  },
  range: { type: "CellRange | null", description: "The marked cells." },
  clear: { type: "() => void", description: "Marks nothing." },
  focus: {
    type: "(cell: CellPosition) => void",
    description: "Goes to a cell, such as the next one down after an edit.",
  },
};

export default {
  kind: "hook",
  id: "use-grid-cells",
  title: "useGridCells",
  description: "Moves the focus between the cells of a grid and marks a range of them.",
  category: "hooks",
  keywords: [
    "data grid",
    "spreadsheet",
    "arrow keys",
    "roving tabindex",
    "cell selection",
    "keyboard navigation",
  ],
  imports: ["useGridCells"],
  usage: `const rows = [
  [4, 8, 15],
  [16, 23, 42],
];

export function Numbers() {
  const { gridProps, cellProps } = useGridCells({
    rowCount: rows.length,
    columnCount: 3,
    selection: "range",
  });

  return (
    <table {...gridProps} aria-label="Numbers">
      <tbody>
        {rows.map((numbers, row) => (
          <tr key={row}>
            {numbers.map((number, column) => (
              <td key={column} {...cellProps({ row, column })}>
                {number}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}`,
  clientUsage: true,
  examples: ["use-grid-cells-plain-grid", "use-grid-cells-with-controls", "use-grid-cells-editing"],
  exampleTitles: {
    "use-grid-cells-plain-grid": "Numbers to add up",
    "use-grid-cells-with-controls": "Cells with controls",
    "use-grid-cells-editing": "Cells to write in",
  },
  notes: [
    {
      id: "when",
      title: "When to use it",
      text: "For cells that people work through one by one, as in a spreadsheet. A table to read needs no grid: screen readers have keys of their own for tables, which a grid takes away.",
    },
    {
      id: "elements",
      title: "The elements",
      text: 'On a `table`, `td` and `th` are cells by themselves. Other elements need `role="row"`, `role="gridcell"` and `role="columnheader"` from you. Give the grid a name. When not all rows are drawn, add `aria-rowcount`, and `aria-rowindex` on each row. Its arrow keys are taken before they reach your own handlers; all others still do.',
    },
    {
      id: "controls",
      title: "Controls in cells",
      text: "A cell with exactly one button, link or checkbox gives it the focus, and the arrow keys go on from there. A field or a select uses the arrow keys itself, so the focus stays on its cell, and so it does with several controls. Enter or F2 goes in, Escape comes back. The hook keeps all other controls out of the Tab order, also those that come later.",
    },
    {
      id: "looks",
      title: "Looks",
      text: "Nothing is drawn. Style the frame of the cell with `focus:`, since a click has to show it too, and the marked ones with `data-selected:`. In forced colours a tint is gone: use the system's `Highlight` there, as the first example does.",
    },
    {
      id: "touch",
      title: "Touch",
      text: "A finger that drags scrolls the grid, and a tap marks a cell. Draw something with `handleProps` in the first and the last cell of `range`, to pull it larger. Make it at least 24 px wide.",
    },
    {
      id: "virtual",
      title: "Rows that aren't drawn",
      text: "Give `rowCount` for all rows, and scroll in `onReveal`: the focus waits until the cell is there. Keep the row with the focus drawn meanwhile, as `useVirtualRows` does.",
      code: 'const { items, scrollToIndex } = useVirtualRows({ count, getKey, estimate: 40, scroller });\nconst grid = useGridCells({\n  rowCount: count,\n  columnCount: 8,\n  onReveal: ({ row }) => scrollToIndex(row, { align: "nearest" }),\n});',
    },
  ],
  signature: "useGridCells(options: UseGridCellsOptions): UseGridCellsReturn",
  parameters: Object.fromEntries(
    Object.entries(options).map(([name, row]) => [`options.${name}`, row]),
  ),
  returns: {
    type: "UseGridCellsReturn",
    description: "Props for your own elements, and where somebody is.",
    rows: returned,
  },
  accessibility:
    "The keys of the ARIA grid pattern: the arrows, mirrored from right to left; Home and End in the row, with Ctrl or Cmd in the whole grid; PageUp and PageDown. With Ctrl or Cmd an arrow goes to the first or last cell that way. In a range Shift with any of them marks more, Ctrl+A marks all, Ctrl+Space the column, Shift+Space the row, and Escape nothing. The grid is one Tab stop, and nothing wraps at its edges. After sorting the focus stays at its place, and when its row goes it moves to the last one. Say in a live region what is marked, such as the sum: the focus alone doesn't tell how large the range is.",
  size: {
    limit: 4300,
    why: "It has all the keys of the pattern, keeps what stands in the cells to one Tab stop, and marks by mouse and touch while the grid scrolls.",
  },
} as const satisfies Item;
