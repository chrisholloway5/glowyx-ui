import { useState } from "react";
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

const deep = `${'{"in":'.repeat(40)}{"end":"the bottom"}${"}".repeat(40)}`;

/** Forty levels, on a phone. */
export function Deep() {
  return <JsonViewer value={deep} label="Deep" defaultOpenDepth={Number.POSITIVE_INFINITY} />;
}

/** What a stranger may send: markup, an address that runs, and a sign that turns the direction. */
export function Hostile() {
  const text = `{
    "<img src=x onerror=window.ran=1>": "<script>window.ran=1</script>",
    "site": "javascript:window.ran=1",
    "a\u202eb": "c\u202ed",
    "id": 123456789012345678901234567890
  }`;
  return <JsonViewer value={text} label="Hostile" />;
}

/** Five megabytes, read when somebody asks for them. */
export function Large() {
  const [text, setText] = useState("{}");
  const load = () => {
    const rows = Array.from({ length: 40_000 }, (_, id) => ({
      id,
      name: `Person number ${id}`,
      email: `p${id}@example.com`,
      tags: ["a", "b"],
      note: null,
      picture: id === 7 ? "QUJD\n".repeat(200_000) : "",
    }));
    setText(JSON.stringify(rows));
  };
  return (
    <>
      <button type="button" onClick={load}>
        Load
      </button>
      <button type="button" onClick={() => setText(`[${"0,".repeat(1_000_100)}0]`)}>
        Load zeros
      </button>
      <output>{text.length}</output>
      <JsonViewer value={text} label="Large" toolbar />
    </>
  );
}
