import { Stepper } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const steps = ["Cart", "Address", "Payment", "Look over", "Done"];
const titles = Object.fromEntries(steps.map((step) => [step, step]));

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <div data-testid="box" style={{ width: 800 }}>
      <Stepper label="compact" steps={steps} titles={titles} value="Payment" />
      <Stepper label="vertical" steps={steps} titles={titles} value="Payment" narrow="vertical" />
      <Stepper label="bar" steps={steps} titles={titles} value="Payment" variant="bar" />
    </div>,
  );
}
