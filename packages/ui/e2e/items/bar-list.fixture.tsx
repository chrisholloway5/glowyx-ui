// A list with long names, for bar-list.spec.ts.
import { createRoot } from "react-dom/client";
import { BarList } from "../../src/components/charts/bar-list.js";

const data = [
  {
    name: "How to install it on a computer without the internet",
    description: "For schools and ships",
    value: 900,
    href: "#install",
  },
  {
    name: "https://example.com/a/path/without/any/space/that/goes/on/and/on/until/the/very/end.html",
    value: 450,
  },
  ...Array.from({ length: 10 }, (_, i) => ({ name: `Page ${i + 3}`, value: 40 - i })),
];

const root = document.getElementById("root");
if (root)
  createRoot(root).render(<BarList data={data} max={4} share label="Top pages" locale="en-US" />);
