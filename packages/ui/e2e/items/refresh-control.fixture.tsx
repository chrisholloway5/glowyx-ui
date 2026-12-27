// A control with a long age, for refresh-control.spec.ts.
import { RefreshControl } from "glowyx-ui";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    loads?: number;
  }
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <RefreshControl
    updatedAt={Date.now() - 3 * 60_000}
    staleAfter={600}
    locale="en-US"
    onRefresh={async () => {
      await new Promise((done) => setTimeout(done, 400));
      window.loads = (window.loads ?? 0) + 1;
    }}
  />,
);
