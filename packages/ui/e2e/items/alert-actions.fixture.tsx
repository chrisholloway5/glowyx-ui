import {
  AlertActions,
  AlertClose,
  AlertDescription,
  AlertTitle,
  Button,
  DismissibleAlert,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

export function InAColumn() {
  const [closed, setClosed] = useState(0);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <button type="button">Before</button>
      {["first", "second"].map((name) => (
        <DismissibleAlert
          key={name}
          variant="success"
          data-testid={name}
          onOpenChange={() => setClosed((count) => count + 1)}
        >
          <AlertTitle>Your report is ready</AlertTitle>
          <AlertDescription>We also sent it to everyone in the project.</AlertDescription>
          <AlertClose label={`Dismiss ${name}`} />
        </DismissibleAlert>
      ))}
      <input aria-label="Search" data-testid="after" />
      <output>{closed} closed</output>
    </div>
  );
}

export function AtTheEnd() {
  const [width, setWidth] = useState(560);
  return (
    <div style={{ width }}>
      {(["sm", "md"] as const).map((size) => (
        <DismissibleAlert key={size} size={size} data-testid={`end-${size}`}>
          <AlertTitle>Version 2.4 is ready</AlertTitle>
          <AlertActions placement="end">
            <Button size="sm" variant="outline">
              Restart
            </Button>
          </AlertActions>
          <AlertClose label={`Dismiss ${size}`} />
        </DismissibleAlert>
      ))}
      <button type="button" onClick={() => setWidth(240)}>
        Narrow
      </button>
    </div>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <main>
      <InAColumn />
      <AtTheEnd />
    </main>,
  );
}
