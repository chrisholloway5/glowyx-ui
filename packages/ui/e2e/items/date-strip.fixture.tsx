import { DateStrip } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const shared = { locale: "en-GB", today: "2026-12-24" } as const;

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ display: "grid", gap: 40, padding: 16 }}>
    <DateStrip {...shared} aria-label="Week" defaultValue="2026-12-24" />
    <DateStrip {...shared} aria-label="Auto" days="auto" aligned={false} />
    <div dir="rtl">
      <DateStrip {...shared} aria-label="Turned" />
    </div>
  </main>,
);
