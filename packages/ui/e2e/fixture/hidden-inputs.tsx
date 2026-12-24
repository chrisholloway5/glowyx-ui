// A part that holds a hidden input which has a name and, as yet, no style: hidden-inputs.spec.ts reads its position.
import { Card } from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <main>
    <Card data-testid="named">
      <input aria-hidden="true" tabIndex={-1} name="plan" />
    </Card>
    <Card data-testid="unnamed">
      <input aria-hidden="true" tabIndex={-1} />
    </Card>
  </main>,
);
