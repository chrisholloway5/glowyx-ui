import { AutoHeight, Collapsible, CollapsibleContent, CollapsibleTrigger } from "glowyx-ui";
import { useState } from "react";

const Next = () => <p data-testid="next">What comes next</p>;

export function List() {
  const [rows, setRows] = useState(2);
  return (
    <main style={{ padding: 20 }}>
      <button type="button" onClick={() => setRows(rows + 5)}>
        More
      </button>
      <button type="button" onClick={() => setRows(1)}>
        One
      </button>
      <AutoHeight duration={0.6} onSettled={() => document.body.setAttribute("data-settled", "")}>
        {["a", "b", "c", "d", "e", "f", "g"].slice(0, rows).map((row) => (
          <p key={row} style={{ margin: "10px 0", height: 20, width: "100%" }}>
            Row {row}
          </p>
        ))}
        <p>
          A line of words that is long enough to break into two or three once the window is as
          narrow as a phone is.
        </p>
      </AutoHeight>
      <Next />
    </main>
  );
}

export function Toolbar() {
  const [more, setMore] = useState(false);
  return (
    <main style={{ padding: 20 }}>
      <button type="button" onClick={() => setMore(!more)}>
        More
      </button>
      <AutoHeight axis="both" duration={0.6}>
        <span>Bold and italic{more && ", underlined and struck through"}</span>
      </AutoHeight>
    </main>
  );
}

export function Panel() {
  return (
    <main style={{ padding: 20 }}>
      <AutoHeight duration={2}>
        <Collapsible>
          <CollapsibleTrigger>Details</CollapsibleTrigger>
          <CollapsibleContent>
            <p style={{ height: 200 }}>Everything about it</p>
          </CollapsibleContent>
        </Collapsible>
      </AutoHeight>
      <Next />
    </main>
  );
}
