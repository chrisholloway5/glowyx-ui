import { ErrorBudget } from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <ErrorBudget
    label="May"
    target={0.999}
    window={{ from: "2026-05-01", to: "2026-05-31" }}
    points={[
      { at: "2026-05-05", bad: 40, total: 5760 },
      { at: "2026-05-11", bad: 30, total: 8640 },
    ]}
    locale="en-US"
  />,
);
