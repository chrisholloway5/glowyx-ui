import { Button, Indicator } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

export function Marks() {
  const [count, setCount] = useState(9);
  const [pressed, setPressed] = useState(0);
  return (
    <div style={{ display: "flex", gap: 24, padding: 40, alignItems: "center" }}>
      <Indicator data-testid="inbox" count={count} label={`${count} unread`}>
        <Button variant="outline" onClick={() => setPressed((n) => n + 1)}>
          Inbox
        </Button>
      </Indicator>
      <button type="button" data-testid="more" onClick={() => setCount((n) => n + 1)}>
        One more
      </button>
      <output>{pressed}</output>
      <a href="#ada">
        <Indicator dot pulse tone="success" label="online" data-testid="face">
          <span style={{ display: "block", width: 40, height: 40, borderRadius: 20 }}>AS</span>
        </Indicator>
      </a>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Marks />);
