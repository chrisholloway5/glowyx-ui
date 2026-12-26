import { LoadMore } from "glowyx-ui";
import { useLayoutEffect, useRef, useState } from "react";

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
const row = { height: 50, margin: 0, padding: 0 };

/** Counts the requests where the test can read them. */
function count() {
  const { dataset } = document.documentElement;
  dataset.requests = String(Number(dataset.requests ?? 0) + 1);
}

function Rows({ from, to }: { from: number; to: number }) {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i).map((n) => (
    <li key={n} style={row}>
      Entry {n}
    </li>
  ));
}

/** The page scrolls, and loads by itself. */
export function Auto() {
  const [to, setTo] = useState(5);
  return (
    <>
      <ul style={{ margin: 0, padding: 0 }}>
        <Rows from={1} to={to} />
      </ul>
      <LoadMore
        auto
        ahead={100}
        hasMore={to < 60}
        onLoadMore={async () => {
          count();
          await pause(60);
          setTo((to) => to + 5);
        }}
      />
    </>
  );
}

/** A button below a list in the page. The test says when the answer comes. */
export function Press() {
  const [to, setTo] = useState(20);
  return (
    <>
      <ul style={{ margin: 0, padding: 0 }}>
        <Rows from={1} to={to} />
      </ul>
      <LoadMore
        hasMore={to < 60}
        onLoadMore={async () => {
          await new Promise((done) => document.addEventListener("answer", done, { once: true }));
          setTo((to) => to + 10);
        }}
      />
      <footer style={{ height: 600 }}>The end of the page</footer>
    </>
  );
}

/** Messages in a box that begins at its lower end, with older ones above. */
export function Older() {
  const [from, setFrom] = useState(41);
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, []);
  return (
    <div ref={box} data-testid="box" style={{ height: 300, overflowY: "auto" }}>
      <LoadMore
        at="start"
        hasMore={from > 1}
        labels={{ load: "Earlier messages" }}
        onLoadMore={async () => {
          count();
          await pause(150);
          setFrom((from) => from - 20);
        }}
      />
      <ul style={{ margin: 0, padding: 0 }}>
        <Rows from={from} to={60} />
      </ul>
    </div>
  );
}

/** One long word of another language, in a narrow column. */
export function Narrow() {
  return (
    <div style={{ width: 220 }}>
      <LoadMore
        hasMore
        variant="progress"
        loaded={3}
        total={12}
        labels={{ load: "Unverträglichkeitsbescheinigungen" }}
        onLoadMore={async () => {}}
      />
    </div>
  );
}
