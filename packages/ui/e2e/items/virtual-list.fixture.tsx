// Lists of every kind, in an app without Tailwind, for virtual-list.spec.ts.
import { VirtualList, type VirtualListHandle } from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    /** The last range that onVisibleRangeChange told of the list with rows of any height. */
    range?: { first: number; last: number };
  }
}

const upTo = (length: number, from = 0) => Array.from({ length }, (_, index) => from + index);
const tall = (id: number) => 24 + ((Math.abs(id) * 7919) % 90);
const groups = upTo(50).map((group) => ({ index: group * 40, label: `Group ${group}` }));

function AnyHeight() {
  const [ids, setIds] = useState(() => upTo(10_000));
  const handle = useRef<VirtualListHandle>(null);
  return (
    <div>
      <button
        type="button"
        onClick={() => setIds((now) => [...upTo(50, (now[0] ?? 0) - 50), ...now])}
      >
        Add in front
      </button>
      <button type="button" onClick={() => handle.current?.scrollToKey(7000)}>
        Go to 7000
      </button>
      <VirtualList
        data-testid="any-height"
        items={ids}
        getKey={(id) => id}
        label="Any height"
        height={400}
        handleRef={handle}
        onVisibleRangeChange={(range) => {
          window.range = range;
        }}
      >
        {(id) => (
          <div style={{ height: tall(id) }}>
            <button type="button">Row {id}</button>
          </div>
        )}
      </VirtualList>
    </div>
  );
}

function Page() {
  return (
    <main>
      <AnyHeight />
      <VirtualList
        data-testid="groups"
        items={upTo(2000)}
        getKey={(id) => id}
        groups={groups}
        estimate={30}
        label="Groups"
        height={300}
      >
        {(id) => <div style={{ height: 30 }}>Item {id}</div>}
      </VirtualList>
      <div data-testid="frame" style={{ width: 820 }}>
        <VirtualList
          data-testid="grid"
          items={upTo(5000)}
          getKey={(id) => id}
          columns="auto"
          minColumnWidth={200}
          estimate={60}
          label="Cards"
          height={300}
        >
          {(id) => <div style={{ height: 60 }}>Card {id}</div>}
        </VirtualList>
      </div>
      <VirtualList
        data-testid="css"
        items={upTo(1500)}
        getKey={(id) => id}
        strategy="css"
        estimate={30}
        label="All in the page"
        height={300}
      >
        {(id) => <div style={{ height: 30 }}>Receipt no. {9000 + id}.</div>}
      </VirtualList>
    </main>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Page />);
