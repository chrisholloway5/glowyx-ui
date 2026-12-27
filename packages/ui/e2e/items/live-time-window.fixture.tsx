// A live window in a zone of its own, for live-time-window.spec.ts.
import { LiveTimeWindow } from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <LiveTimeWindow locale="en-US" timeZone="UTC" />,
);
