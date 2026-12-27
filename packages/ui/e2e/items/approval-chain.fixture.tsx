import { ApprovalChain, type ApprovalStep } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const step = (id: string, title: string): ApprovalStep => ({
  id,
  title,
  need: "all",
  people: [{ id, name: "Anneliese-Katharina Oyelaran-Lindqvist", state: "waiting" }],
});
const steps = [step("a", "Team lead"), step("b", "Finance"), step("c", "Board")];

function Both() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div style={{ width: 800 }} data-testid="wide">
        <ApprovalChain orientation="horizontal" steps={steps} />
      </div>
      <div style={{ width: 288 }} data-testid="narrow">
        <ApprovalChain orientation="horizontal" steps={steps} />
      </div>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Both />);
