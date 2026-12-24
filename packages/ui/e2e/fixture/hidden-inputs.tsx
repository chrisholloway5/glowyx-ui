// Parts that hold a hidden input without a style: hidden-inputs.spec.ts reads their position.
import { Card } from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <main>
    <Card data-testid="named">
      <input aria-hidden="true" tabIndex={-1} name="plan" />
    </Card>
    <Card data-testid="marked">
      <input aria-hidden="true" tabIndex={-1} data-unseen="" />
    </Card>
    <Card data-testid="unnamed">
      <input aria-hidden="true" tabIndex={-1} />
    </Card>
  </main>,
);
