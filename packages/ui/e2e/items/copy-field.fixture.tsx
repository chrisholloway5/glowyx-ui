import { CopyField } from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ width: 280 }}>
    <input aria-label="Paste here" />
    <CopyField label="Link" value="https://example.com/join/quiet-harbour-27" />
    <CopyField label="Key" value="sk_example_71c0be2d9a834f2a" secret />
  </main>,
);
