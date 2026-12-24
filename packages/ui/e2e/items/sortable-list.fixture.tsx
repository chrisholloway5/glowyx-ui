// Lists to put in order, for sortable-list.spec.ts.
import {
  SortableGroup,
  SortableHandle,
  SortableItem,
  SortableList,
  type SortableListOwnProps,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    /** Every order that a list was given, such as "b a c". */
    orders: string[];
  }
}
window.orders = [];

function Letters(props: Partial<SortableListOwnProps>) {
  return (
    <SortableList
      label="Letters"
      defaultValue={["a", "b", "c", "d"]}
      onValueChange={(ids) => window.orders.push(ids.join(" "))}
      {...props}
    >
      {(id) => (
        <SortableItem value={id} data-id={id}>
          <SortableHandle />
          <span style={{ height: id === "c" ? 60 : 30 }}>{id}</span>
          <input aria-label={`Note on ${id}`} style={{ width: 80 }} />
        </SortableItem>
      )}
    </SortableList>
  );
}

const many = Array.from({ length: 20 }, (_, index) => `m${index}`);

function App() {
  return (
    <main style={{ display: "grid", gap: 40, maxWidth: 420, marginBottom: 800 }}>
      <section data-testid="plain">
        <Letters variant="separated" />
      </section>
      <section data-testid="fixed">
        <Letters isItemDisabled={(id) => id === "b"} />
      </section>
      <section data-testid="long">
        <Letters handle="item" defaultValue={many} style={{ maxHeight: 200, overflowY: "auto" }} />
      </section>
      <SortableGroup
        data-testid="group"
        defaultValue={{ one: ["x", "y"], two: [] }}
        style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, alignItems: "start" }}
      >
        <Letters id="one" label="One" />
        <Letters id="two" label="Two" empty="Nothing here" />
      </SortableGroup>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
