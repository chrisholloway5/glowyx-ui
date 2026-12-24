import { OpinionScale } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const points = ["Disagree strongly", "Disagree", "Neither", "Agree", "Agree strongly"].map(
  (label, index) => ({ value: index + 1, label }),
);

createRoot(document.getElementById("root") as HTMLElement).render(
  <main>
    <OpinionScale aria-label="Numbers" startLabel="Not likely" endLabel="Very likely" />
    <OpinionScale aria-label="Words" points={points} />
  </main>,
);
