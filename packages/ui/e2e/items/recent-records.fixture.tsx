import { useState } from "react";
import { createRoot } from "react-dom/client";
import { type RecentRecord, RecentRecords } from "../../src/components/ui/recent-records.js";

const title = "Order for the autumn fair of the bakers of the whole northern district";

function App() {
  const [records, setRecords] = useState<RecentRecord[]>(
    ["1", "2", "3"].map((id) => ({
      id,
      kind: "order",
      title: `${title} ${id}`,
      href: `#${id}`,
      at: Date.UTC(2026, 4, Number(id)),
    })),
  );
  return (
    <RecentRecords
      records={records}
      kinds={{ order: { label: "Order" } }}
      locale="en-US"
      onPinnedChange={(id, pinned) =>
        setRecords((all) => all.map((one) => (one.id === id ? { ...one, pinned } : one)))
      }
      onRemove={(id) => setRecords((all) => all.filter((one) => one.id !== id))}
    />
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
