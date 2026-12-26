// A bar with a part that is next to nothing, and the same one in a page that runs from the right.
import { createRoot } from "react-dom/client";
import { ShareBar } from "../../src/components/charts/share-bar.js";

const files = [
  { kind: "Films", size: 700 },
  { kind: "Mail", size: 1 },
  { kind: "Photos", size: 200 },
];

export function Bars() {
  const props = {
    data: files,
    index: "kind",
    series: { key: "size", label: "Size" },
    total: 1000,
    size: "lg",
    labels: true,
    locale: "en-US",
  } as const;
  return (
    <main style={{ display: "grid", gap: 24, padding: 16 }}>
      <ShareBar {...props} label="Storage" />
      <div dir="rtl">
        <ShareBar {...props} label="From the right" />
      </div>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Bars />);
