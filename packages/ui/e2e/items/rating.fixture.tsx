import { Rating, RatingDisplay } from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ padding: 20 }}>
    <Rating aria-label="Whole" />
    <br />
    <Rating aria-label="Half" step={0.5} />
    <br />
    <RatingDisplay value={4.3} />
  </main>,
);
