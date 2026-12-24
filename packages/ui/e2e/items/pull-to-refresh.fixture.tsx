import {
  Drawer,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
  PullToRefresh,
  PullToRefreshButton,
} from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

/** Rows of 40px. Each refresh waits for an `answer`, and puts three new ones on top. */
function useRows(name: string) {
  const [first, setFirst] = useState(0);
  const [runs, setRuns] = useState(0);
  const refresh = async () => {
    setRuns((runs) => runs + 1);
    await new Promise((resolve) => document.addEventListener("answer", resolve, { once: true }));
    setFirst((first) => first - 3);
  };
  const rows = Array.from({ length: 30 - first }, (_, i) => first + i);
  const list = (
    <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
      {rows.map((n) => (
        <li key={n} style={{ height: 40 }}>
          {name} {n}
        </li>
      ))}
    </ul>
  );
  return { list, refresh, runs };
}

function Box() {
  const { list, refresh, runs } = useRows("Row");
  const box = useRef<HTMLDivElement>(null);
  return (
    <>
      <output data-testid="runs">{runs}</output>
      <div
        ref={box}
        data-testid="box"
        style={{ height: 300, overflowY: "auto", overscrollBehaviorY: "none" }}
      >
        <PullToRefresh
          data-testid="feed"
          onRefresh={refresh}
          button="none"
          header={
            <div style={{ position: "sticky", top: 0 }}>
              <PullToRefreshButton>Fetch</PullToRefreshButton>
            </div>
          }
        >
          {list}
        </PullToRefresh>
      </div>
      <button type="button" onClick={() => box.current?.scrollTo(0, 400)}>
        Scroll
      </button>
    </>
  );
}

function InDrawer() {
  const { list, refresh, runs } = useRows("Drawer row");
  return (
    <Drawer>
      <DrawerTrigger>Open drawer</DrawerTrigger>
      <DrawerContent>
        <DrawerTitle>Rows</DrawerTitle>
        <output data-testid="drawer-runs">{runs}</output>
        <div style={{ height: 200, overflowY: "auto" }}>
          <PullToRefresh data-testid="drawer-feed" onRefresh={refresh}>
            {list}
          </PullToRefresh>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function Page() {
  const [there, setThere] = useState(true);
  return (
    <main>
      {there && <Box />}
      <button type="button" onClick={() => setThere(false)}>
        Remove
      </button>
      <InDrawer />
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
