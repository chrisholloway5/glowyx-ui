import { MenuItem, SplitButton, SplitButtonAction, SplitButtonMenu } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function App() {
  const [sent, setSent] = useState(0);
  return (
    <div style={{ padding: 120 }}>
      <SplitButton aria-label="Send">
        <SplitButtonAction onClick={() => setSent((count) => count + 1)}>
          Send the newsletter now
        </SplitButtonAction>
        <SplitButtonMenu label="More ways to send">
          <MenuItem>Later</MenuItem>
        </SplitButtonMenu>
      </SplitButton>
      <output>{sent}</output>
      <br />
      <SplitButton
        aria-label="Merge"
        items={{ rebase: "Rebase", squash: "Squash all changes and merge" }}
      >
        <SplitButtonAction />
        <SplitButtonMenu label="Ways to merge" />
      </SplitButton>
      <div data-testid="narrow" style={{ display: "flex", width: 140 }}>
        <SplitButton aria-label="Publish">
          <SplitButtonAction>Publish for everybody in the team</SplitButtonAction>
          <SplitButtonMenu label="More ways to publish">
            <MenuItem>Later</MenuItem>
          </SplitButtonMenu>
        </SplitButton>
      </div>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
