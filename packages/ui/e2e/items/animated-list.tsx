import { AnimatedList, Card } from "glowyx-ui";
import { type CSSProperties, type ReactNode, useState } from "react";

const plain: CSSProperties = { margin: 0, padding: 0, listStyle: "none" };
const row: CSSProperties = {
  height: 60,
  boxSizing: "border-box",
  border: "1px solid silver",
  background: "white",
};
const panel: CSSProperties = { height: 300, overflow: "auto" };

/** Four cards, and a button that puts the next one on top. */
export function Feed() {
  const [shown, setShown] = useState([1, 2, 3, 4]);
  const [next, setNext] = useState(5);
  const add = () => {
    setShown([next, ...shown]);
    setNext(next + 1);
  };
  return (
    <main style={{ padding: 24 }}>
      <button type="button" onClick={add}>
        Add
      </button>
      <AnimatedList style={{ ...plain, display: "grid", gap: 12 }}>
        {shown.map((n) => (
          <Card key={n} render={<li />} style={row}>
            {`Row ${n}`}
          </Card>
        ))}
      </AnimatedList>
    </main>
  );
}

/** Nothing has begun when a test takes hold of these. */
export function Slow() {
  return (
    <AnimatedList delay={10} color="rgb(255, 0, 0)" style={plain}>
      <li style={row}>First</li>
      <li style={row}>Second</li>
    </AnimatedList>
  );
}

export function Hundreds() {
  return (
    <AnimatedList style={plain}>
      {Array.from({ length: 300 }, (_, i) => `Row ${i + 1}`).map((name) => (
        <li key={name}>{name}</li>
      ))}
    </AnimatedList>
  );
}

/** A list below the fold, with a button in its eighth item. */
export function Below() {
  return (
    <main>
      <button type="button">Before</button>
      <div style={{ height: 1500 }} />
      <AnimatedList style={plain}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <li key={n} style={row}>
            {n === 8 ? <button type="button">Open</button> : `Row ${n}`}
          </li>
        ))}
      </AnimatedList>
      <div style={{ height: 1500 }} />
    </main>
  );
}

/** Forty rows, and a button that puts `row-0` on top of them. */
function Long({ before, around, ...props }: LongProps) {
  const [first, setFirst] = useState(1);
  const list = (
    <AnimatedList {...props} style={{ ...plain, ...props.style }}>
      {Array.from({ length: 41 - first }, (_, i) => first + i).map((n) => (
        <li key={n} data-testid={`row-${n}`} style={row}>
          {`Row ${n}`}
        </li>
      ))}
    </AnimatedList>
  );
  return (
    <>
      <button type="button" style={{ position: "fixed", zIndex: 1 }} onClick={() => setFirst(0)}>
        Add
      </button>
      <div style={{ height: before }} />
      {around ? around(list) : list}
    </>
  );
}

interface LongProps {
  /** Space above the list, in pixels. */
  before: number;
  around?: (list: ReactNode) => ReactNode;
  style?: CSSProperties;
  "data-testid"?: string;
}

export function LongInPage() {
  return <Long before={300} />;
}

export function LongInItself() {
  return <Long before={300} style={panel} data-testid="rows" />;
}

export function LongInPanel() {
  return (
    <Long
      before={300}
      around={(list) => (
        <div data-testid="panel" style={panel}>
          <div style={{ height: 100 }} />
          {list}
        </div>
      )}
    />
  );
}

/** A list that keeps its height when an item in it grows. */
export function Fixed() {
  const [height, setHeight] = useState(60);
  const [added, setAdded] = useState(false);
  return (
    <main>
      <button type="button" onClick={() => setHeight(140)}>
        More
      </button>
      <button type="button" onClick={() => setAdded(true)}>
        Add
      </button>
      <AnimatedList style={{ ...plain, height: 400, overflow: "hidden" }}>
        {added && (
          <li key="new" style={row}>
            New
          </li>
        )}
        <li key="first" style={{ ...row, height }}>
          First
        </li>
        <li key="second" data-testid="second" style={row}>
          Second
        </li>
      </AnimatedList>
    </main>
  );
}
