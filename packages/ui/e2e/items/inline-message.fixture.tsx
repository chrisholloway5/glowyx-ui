import { InlineMessage } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const tones = ["loading", "success", "warning", "error", "info"] as const;

export function Changing() {
  const [step, setStep] = useState(0);
  return (
    <div>
      <button type="button" onClick={() => setStep(step + 1)}>
        Next tone
      </button>
      <p>
        <InlineMessage tone={tones[step % tones.length]} toneLabel={null} data-testid="changing">
          Uploading
        </InlineMessage>
      </p>
    </div>
  );
}

export function Quiet() {
  const [text, setText] = useState<string>();
  return (
    <div>
      <div data-testid="row" style={{ display: "flex", gap: 20, width: "max-content" }}>
        <button type="button" onClick={() => setText("Saved")}>
          Save
        </button>
        <InlineMessage live="polite" tone="success">
          {text}
        </InlineMessage>
      </div>
      <div data-testid="column">
        <InlineMessage live="assertive" tone="error" />
      </div>
    </div>
  );
}

export function Narrow() {
  return (
    <table style={{ width: 160, tableLayout: "fixed", whiteSpace: "nowrap" }}>
      <tbody>
        <tr>
          <td style={{ padding: 0 }}>
            <InlineMessage tone="error" data-testid="narrow">
              Row 18 has no date, and neither has row 24 of quarterly-report-with-a-long-name.csv
            </InlineMessage>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export function InLine() {
  return (
    <p>
      <span data-testid="before">Backup</span>{" "}
      <InlineMessage tone="success" size="md" data-testid="in-line">
        Done
      </InlineMessage>
    </p>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <main>
      <Changing />
      <Quiet />
      <Narrow />
      <InLine />
    </main>,
  );
}
