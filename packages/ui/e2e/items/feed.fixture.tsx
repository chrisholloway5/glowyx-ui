import { Feed, FeedItem, type FeedOwnProps } from "glowyx-ui";
import { useEffect, useState } from "react";

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

/** What the test sends to the page. */
function useSent(name: string, act: () => void) {
  useEffect(() => {
    document.addEventListener(name, act);
    return () => document.removeEventListener(name, act);
  });
}

const News = (props: Omit<FeedOwnProps<number>, "getKey" | "children">) => (
  <Feed label="News" {...props} getKey={(n) => n}>
    {(n) => (
      <FeedItem aria-label={`Post ${n}`} style={{ height: 120, background: "#ddd" }}>
        <button type="button">Like {n}</button>
      </FeedItem>
    )}
  </Feed>
);

const Head = () => <h1 style={{ height: 200 }}>The harbour news</h1>;

/** Posts that come in above by themselves, in the page. */
export function Pushed() {
  const [items, setItems] = useState(() => range(20, 40));
  useSent("push", () => setItems(([first = 0, ...rest]) => [...range(first - 3, first), ...rest]));
  useSent("remove", () => setItems((items) => items.filter((n) => n < 22 || n > 26)));
  return (
    <>
      <Head />
      <News items={items} />
    </>
  );
}

/** The same in a box, with nothing before the feed. */
export function PushedInABox() {
  const [from, setFrom] = useState(20);
  useSent("push", () => setFrom((from) => from - 3));
  return (
    <div data-testid="box" style={{ height: 400, overflowY: "auto" }}>
      <News items={range(from, 40)} separation="lines" />
    </div>
  );
}

/** New ones that wait on the pill. */
export function Offered() {
  const [from, setFrom] = useState(20);
  const [count, setCount] = useState(0);
  useSent("push", () => setCount((count) => count + 3));
  return (
    <>
      <Head />
      <News
        items={range(from, 40)}
        newCount={count}
        onShowNew={async () => {
          await pause(100);
          setFrom(from - count);
          setCount(0);
        }}
      />
    </>
  );
}

/** People come back to the thirtieth. */
export function ComeBack() {
  return (
    <>
      <Head />
      <News items={range(20, 40)} initialKey={30} />
    </>
  );
}

/** Loads twice by itself, and then waits. */
export function Growing() {
  const [to, setTo] = useState(8);
  return (
    <>
      <Head />
      <News
        items={range(1, to)}
        hasMore={to < 60}
        auto={2}
        onLoadMore={async () => {
          await pause(60);
          setTo((to) => to + 8);
        }}
      />
      <a href="#end">Below the feed</a>
    </>
  );
}

/** One that is taller than the window. */
export function Tall() {
  return (
    <Feed label="Stories" items={["one", "two", "three"]} getKey={(name) => name}>
      {(name) => (
        <FeedItem aria-label={name} style={{ height: name === "two" ? 1200 : 200 }}>
          {name}
        </FeedItem>
      )}
    </Feed>
  );
}
