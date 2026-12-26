import { Countdown, CountdownEnd } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const day = 86_400_000;
const to = Date.now() + 120 * day;

createRoot(document.getElementById("root") as HTMLElement).render(
  <main>
    <div style={{ width: 230, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <Countdown to={to} variant="tiles" size="lg" aria-label="In a narrow card" />
      <Countdown to={to} variant="ring" size="lg" aria-label="Rings in a narrow card" />
    </div>
    <Countdown to={to} variant="tiles" aria-label="With room" />
    <Countdown to={Date.now() - day} variant="flip" aria-label="Over">
      <CountdownEnd>Doors are open</CountdownEnd>
    </Countdown>
  </main>,
);
