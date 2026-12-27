import { createRoot } from "react-dom/client";
import { StagePath } from "../../src/components/ui/stage-path.js";

const stages = ["New", "Qualified", "Talks", "Offer", "Signing", "Delivery", "Live"].map(
  (label, i) => ({
    id: String(i),
    label,
    needs: i === 2 ? [{ id: "b", label: "Budget known", done: false }] : [],
  }),
);

const root = document.getElementById("root");
if (root) createRoot(root).render(<StagePath stages={stages} defaultValue="2" locale="en-US" />);
