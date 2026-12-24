import { Status } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <main>
      {(["dot", "icon", "soft", "outline"] as const).map((variant) => (
        <div key={variant} style={{ width: 120 }}>
          <Status variant={variant} tone="warning" pulse data-testid={variant}>
            Slower than usual since Tuesday, donaudampfschifffahrt
          </Status>
        </div>
      ))}
      <p>
        <span data-testid="before">Search</span>{" "}
        <Status variant="soft" tone="success" data-testid="in-line">
          Online
        </Status>
      </p>
      {(["sm", "md", "lg"] as const).map((size) => (
        <Status key={size} variant="soft" size={size} data-testid={size}>
          Online
        </Status>
      ))}
    </main>,
  );
}
