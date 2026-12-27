import { DecisionBox } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const reasons = [
  { id: "cover", label: "Nobody can cover for this" },
  { id: "dates", label: "The dates clash" },
];

function Narrow() {
  return (
    <div style={{ width: 288 }} data-testid="box">
      <DecisionBox subject="the holiday of Ana Lindqvist-Oyelaran" reasons={reasons} />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Narrow />);
