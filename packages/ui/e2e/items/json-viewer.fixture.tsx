import { JsonViewer } from "../../src/components/ui/json-viewer.js";

const order = {
  id: 1042,
  customer: { name: "Ana Silva", token: "x".repeat(300) },
  items: [{ name: "Desk lamp" }, { name: "Shade" }],
};

export function Small() {
  return (
    <div style={{ padding: 16 }}>
      <JsonViewer value={order} label="Order" defaultOpenDepth={3} toolbar />
    </div>
  );
}

const many = {
  rows: Array.from({ length: 50_000 }, (_, id) => ({ id, city: id === 4321 ? "Braga" : "Porto" })),
};

/** Far more than fits, below something that would move if the page scrolled. */
export function Many() {
  return (
    <div style={{ padding: 16 }}>
      <JsonViewer value={many} label="Rows" toolbar defaultOpenDepth={3} style={{ height: 300 }} />
      <div style={{ height: 3000 }} />
    </div>
  );
}

export function Broken() {
  const lines = Array.from({ length: 400 }, (_, i) => `  "key${i}": ${i === 300 ? "nope" : i}`);
  return (
    <JsonViewer value={`{\n${lines.join(",\n")}\n}`} label="Settings" style={{ height: 300 }} />
  );
}
