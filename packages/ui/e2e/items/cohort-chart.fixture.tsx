import { CohortChart } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const data = Array.from({ length: 12 }, (_, i) => ({
  label: i === 11 ? "3 February" : `Week ${i + 1}`,
  size: 400 + i,
  values: Array.from({ length: 12 - i }, (_, period) => Math.round((400 + i) / (1 + period / 4))),
}));

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ padding: 16 }}>
    <CohortChart data={data} label="Retention" locale="en-US" defaultValue={null} />
  </main>,
);
