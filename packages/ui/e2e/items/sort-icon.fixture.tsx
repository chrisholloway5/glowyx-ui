import { useState } from "react";
import { createRoot } from "react-dom/client";
import { SortIcon } from "../../src/components/icons/sort-icon.js";

const kinds = ["arrows", "chevrons", "bars", "letters"] as const;
const states = [undefined, "ascending", "descending"] as const;

function App() {
  const [state, setState] = useState(0);
  return (
    <div style={{ padding: 20 }}>
      <button type="button" onClick={() => setState((state + 1) % 3)}>
        Sort
      </button>
      <table>
        <thead>
          <tr>
            {kinds.map((kind) => (
              <th key={kind} aria-sort={states[state]} data-testid={kind}>
                {kind}
                <SortIcon kind={kind} />
              </th>
            ))}
            <th data-testid="several">
              several
              <SortIcon direction={states[state] ?? "none"} order={state === 0 ? null : 2} />
            </th>
          </tr>
        </thead>
      </table>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
