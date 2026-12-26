import { AnimatedList, Card } from "glowyx-ui";
import {
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";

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

/** The delay keeps the first of them from ending before a test has looked. */
export function Hundreds() {
  return (
    <AnimatedList delay={10} style={plain}>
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

/** Forty rows, a button that puts `row-0` on top of them, then `row--1`, and two that take one away. */
function Long({ before, around, item: Item = "li", ...props }: LongProps) {
  const [shown, setShown] = useState(() => Array.from({ length: 40 }, (_, i) => i + 1));
  const dismiss = (row: number) => setShown(shown.filter((n) => n !== row));
  const list = (
    <AnimatedList {...props} style={{ ...plain, ...props.style }}>
      {shown.map((n) => (
        <Item key={n} data-testid={`row-${n}`} style={row}>
          {`Row ${n}`}
        </Item>
      ))}
    </AnimatedList>
  );
  return (
    <>
      <div style={{ position: "fixed", zIndex: 1 }}>
        <button type="button" onClick={() => setShown([(shown[0] ?? 1) - 1, ...shown])}>
          Add
        </button>
        <button type="button" onClick={() => dismiss(3)}>
          Dismiss 3
        </button>
        <button type="button" onClick={() => dismiss(5)}>
          Dismiss 5
        </button>
      </div>
      <div style={{ height: before }} />
      {around ? around(list) : list}
    </>
  );
}

interface LongProps {
  /** Space above the list, in pixels. */
  before: number;
  around?: (list: ReactNode) => ReactNode;
  /** What each row is. Default: a plain `<li>`. */
  item?: "li" | typeof Measured;
  duration?: number;
  style?: CSSProperties;
  "data-testid"?: string;
}

/** Asks for its size in every commit, before the list's own effects. */
function Measured({ style, ...props }: ComponentProps<"li">) {
  const ref = useRef<HTMLLIElement>(null);
  useLayoutEffect(() => {
    ref.current?.getBoundingClientRect();
  });
  return <li {...props} ref={ref} style={{ ...row, ...style }} />;
}

export function LongInPage() {
  return <Long before={300} />;
}

/** The rows take their time to arrive. */
export function LongArriving() {
  return <Long before={300} duration={30} item={Measured} />;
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

/** A panel that keeps its list while it is hidden, and has news when it opens. */
export function Hidden() {
  const [open, setOpen] = useState(true);
  const [shown, setShown] = useState([3, 2, 1]);
  const add = () => setShown([shown.length + 1, ...shown]);
  return (
    <main>
      <button type="button" onClick={() => setOpen(false)}>
        Hide
      </button>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          add();
        }}
      >
        Show with news
      </button>
      <button
        type="button"
        onClick={() => {
          flushSync(() => setOpen(true));
          add();
        }}
      >
        Show, then get news
      </button>
      <div hidden={!open}>
        <AnimatedList style={plain}>
          {shown.map((n) => (
            <li key={n} style={row}>{`Row ${n}`}</li>
          ))}
        </AnimatedList>
      </div>
    </main>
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
