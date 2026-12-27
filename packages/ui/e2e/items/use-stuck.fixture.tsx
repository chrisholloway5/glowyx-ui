// Real sticking, which jsdom has none of: at the top of the page, of a box with a padding and a border and
// of one that holds it itself, at the bottom, and at the start of a table.
import { type StuckEdge, useStuck } from "glowyx-ui";
import { type CSSProperties, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    grow: () => void;
  }
}

function Sticky({ id, edge, style }: { id: string; edge?: StuckEdge; style: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const stuck = useStuck(ref, { edge });
  return (
    <div
      ref={ref}
      data-testid={id}
      data-stuck={stuck}
      style={{ position: "sticky", height: 40, background: "#ddd", ...style }}
    >
      {id}
    </div>
  );
}

const gap = (height: number) => <div style={{ height }} />;

function Page() {
  const [above, setAbove] = useState(50);
  window.grow = () => setAbove(150);
  const cell = useRef<HTMLTableCellElement>(null);
  const cellStuck = useStuck(cell, { edge: "start" });
  return (
    <main>
      <Sticky id="page" style={{ top: 10 }} />
      <div
        data-testid="box"
        style={{ height: 200, overflowY: "auto", padding: 12, border: "3px solid" }}
      >
        <div data-testid="above" style={{ height: above }} />
        <section>
          <Sticky id="top" style={{ top: 8 }} />
          {gap(300)}
        </section>
        {gap(300)}
        <Sticky id="bottom" edge="bottom" style={{ bottom: 0 }} />
      </div>
      <div data-testid="flat" style={{ height: 100, overflowY: "auto" }}>
        <div style={{ height: above }} />
        <Sticky id="inner" style={{ top: 0 }} />
        {gap(600)}
      </div>
      <div data-testid="wide" style={{ width: 200, overflowX: "auto" }}>
        <table style={{ width: 600 }}>
          <tbody>
            <tr>
              <th
                ref={cell}
                data-testid="cell"
                data-stuck={cellStuck}
                style={{ position: "sticky", insetInlineStart: 0, width: 80 }}
              >
                Name
              </th>
              <td>One</td>
              <td>Two</td>
            </tr>
          </tbody>
        </table>
      </div>
      {gap(2000)}
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
