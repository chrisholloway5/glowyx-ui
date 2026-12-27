import { EventStrip } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const rows = ["Server 1", "Server 2", "Server 3"].map((label, row) => ({
  id: label,
  label,
  events: Array.from({ length: 200 }, (_, i) => ((i * 37 + row * 11) % 600) * 60_000),
}));

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <EventStrip label="Restarts" rows={rows} locale="en-US" />
    <EventStrip
      data-testid="days"
      label="Days"
      rows={rows}
      from="1970-01-01"
      to="1970-01-04T13:30"
      locale="de-DE"
    />
  </>,
);
