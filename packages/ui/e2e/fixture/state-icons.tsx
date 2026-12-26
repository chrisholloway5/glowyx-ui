import { type ReactNode, useState } from "react";
import { createRoot } from "react-dom/client";

interface BoardProps<State extends string> {
  states: readonly [State, ...State[]];
  draw: (state: State, id: string) => ReactNode;
}

function Board<State extends string>({ states, draw }: BoardProps<State>) {
  const [state, setState] = useState<State>(states[0]);
  return (
    <div style={{ background: "rgb(200 0 0)", color: "white" }}>
      {states.map((name) => (
        <button key={name} type="button" onClick={() => setState(name)}>
          {name}
        </button>
      ))}
      {/* Whole pixels, so that two icons that look the same have the same picture. */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 96px)", gap: 8 }}>
        {draw(state, "one")}
        {states.map((name) => (
          <div key={name} style={{ height: 96 }}>
            {draw(name, name)}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Puts an icon on the page that goes from state to state by buttons, and beside it one for each state
 * that has been in it from the start. `draw` gives them the test id "one", or that of their state.
 * The ground has no green, so that a picture tells the white icon from it. See ../state-icons.ts.
 */
export function showStates<State extends string>(
  states: BoardProps<State>["states"],
  draw: BoardProps<State>["draw"],
) {
  const root = document.getElementById("root");
  if (root) createRoot(root).render(<Board states={states} draw={draw} />);
}
