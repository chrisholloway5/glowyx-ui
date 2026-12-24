// Grids in an app without Tailwind, for use-grid-cells.spec.ts.
import { type CellRange, useGridCells, useVirtualRows } from "glowyx-ui";
import { useRef } from "react";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    /** The last range, such as "1:0>2:3". */
    markedCells: string;
  }
}
window.markedCells = "";

const tell = (range: CellRange | null) => {
  window.markedCells = range
    ? `${range.start.row}:${range.start.column}>${range.end.row}:${range.end.column}`
    : "none";
};
const upTo = (count: number) => Array.from({ length: count }, (_, index) => index);
const size = { width: 60, minWidth: 60, height: 30, padding: 0, boxSizing: "border-box" } as const;

/** 60 rows and 20 columns in a box that scrolls both ways, below a header that stays. */
function Large() {
  const { gridProps, cellProps, handleProps, range } = useGridCells({
    rowCount: 60,
    columnCount: 20,
    selection: "range",
    headerRow: true,
    onRangeChange: tell,
  });
  const dot = {
    position: "absolute",
    width: 24,
    height: 24,
    background: "red",
    zIndex: 1,
  } as const;
  return (
    <div data-testid="box" style={{ width: 300, height: 210, overflow: "auto" }}>
      <table {...gridProps} aria-label="Large" style={{ borderSpacing: 0, width: 1200 }}>
        <thead style={{ position: "sticky", top: 0, background: "white", zIndex: 2 }}>
          <tr>
            {upTo(20).map((column) => (
              <th key={column} {...cellProps({ row: -1, column })} style={size}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {upTo(60).map((row) => (
            <tr key={row}>
              {upTo(20).map((column) => (
                <td
                  key={column}
                  {...cellProps({ row, column })}
                  style={{ ...size, position: "relative", scrollMarginTop: 30 }}
                >
                  {row}/{column}
                  {(["start", "end"] as const).map(
                    (corner) =>
                      range?.[corner].row === row &&
                      range[corner].column === column && (
                        <span
                          key={corner}
                          {...handleProps(corner)}
                          style={{
                            ...handleProps(corner).style,
                            ...dot,
                            ...(corner === "start" ? { left: 0, top: 0 } : { right: 0, bottom: 0 }),
                          }}
                        />
                      ),
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Virtual() {
  const scroller = useRef<HTMLDivElement>(null);
  const { items, before, after, scrollToIndex } = useVirtualRows({
    count: 5000,
    getKey: (index) => index,
    estimate: 30,
    scroller,
  });
  const { gridProps, cellProps } = useGridCells({
    rowCount: 5000,
    columnCount: 2,
    onReveal: ({ row }) => scrollToIndex(row, { align: "nearest" }),
  });
  return (
    <div ref={scroller} data-testid="virtual" style={{ width: 300, height: 150, overflow: "auto" }}>
      {/* biome-ignore lint/a11y/useSemanticElements: a grid needs no table */}
      <div {...gridProps} role="grid" aria-label="Virtual">
        <div style={{ height: before }} />
        {items.map(({ index: row, key, measure }) => (
          // biome-ignore lint/a11y/useSemanticElements: the same
          // biome-ignore lint/a11y/useFocusableInteractive: its cells take the focus
          <div key={key} ref={measure} role="row" style={{ display: "flex" }}>
            {[0, 1].map((column) => (
              // biome-ignore lint/a11y/useSemanticElements: the same
              // biome-ignore lint/a11y/useFocusableInteractive: the hook gives it its tabIndex
              <div key={column} role="gridcell" {...cellProps({ row, column })} style={size}>
                v{row}/{column}
              </div>
            ))}
          </div>
        ))}
        <div style={{ height: after }} />
      </div>
    </div>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <main>
    <button type="button">Before</button>
    <Large />
    <Virtual />
    <button type="button">After</button>
  </main>,
);
