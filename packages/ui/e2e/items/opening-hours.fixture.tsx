// A shop whose status moves with the clock of the page.
import { OpeningHours } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const day = [{ start: "09:00", end: "18:00" }];
const hours = { timeZone: "Europe/London", week: { 1: day, 2: day, 3: day, 4: day, 5: day } };

createRoot(document.getElementById("root") as HTMLElement).render(
  <main>
    <OpeningHours hours={hours} locale="en-GB" />
  </main>,
);
