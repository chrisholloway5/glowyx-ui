import { SplitLayout, SplitLayoutAside, SplitLayoutMain } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const Table = () => (
  <div style={{ overflowX: "auto" }}>
    <div style={{ width: 2000, height: 40 }} />
  </div>
);

function Scene() {
  return (
    <div style={{ padding: "0 24px" }}>
      <div style={{ width: 400 }}>
        <SplitLayout data-testid="narrow" divided>
          <SplitLayoutMain>Main</SplitLayoutMain>
          <SplitLayoutAside aria-label="Narrow">Aside</SplitLayoutAside>
        </SplitLayout>
      </div>
      <SplitLayout data-testid="wide" divided gap={{ base: 4, lg: 10 }}>
        <SplitLayoutMain>
          <Table />
          <div style={{ height: 1600 }} />
        </SplitLayoutMain>
        <SplitLayoutAside aria-label="Wide" sticky>
          <div style={{ height: 900 }} />
          <button type="button">Last of the aside</button>
        </SplitLayoutAside>
      </SplitLayout>
      <div style={{ width: 600, margin: "0 -24px" }}>
        <SplitLayout data-testid="flush">
          <SplitLayoutMain>Main</SplitLayoutMain>
          <SplitLayoutAside aria-label="Flush" sticky>
            Aside
          </SplitLayoutAside>
        </SplitLayout>
      </div>
      <SplitLayout data-testid="alone" gap={10}>
        <SplitLayoutMain>Alone</SplitLayoutMain>
      </SplitLayout>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Scene />);
