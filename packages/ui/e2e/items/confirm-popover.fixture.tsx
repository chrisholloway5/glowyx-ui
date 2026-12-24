import { Button, ConfirmPopover, ConfirmPopoverContent, ConfirmPopoverTrigger } from "glowyx-ui";
import { useState } from "react";

const pause = () => new Promise((done) => setTimeout(done, 300));

/** A long list in a box that scrolls. Each name is removed after a moment. */
export function Members() {
  const [names, setNames] = useState(() => Array.from({ length: 20 }, (_, i) => `Person ${i + 1}`));
  const [runs, setRuns] = useState(0);
  return (
    <>
      <output>{runs}</output>
      <button type="button">Elsewhere</button>
      <div data-testid="box" style={{ height: 400, overflow: "auto", marginTop: 100 }}>
        <ul>
          {names.map((name) => (
            <li key={name} style={{ display: "flex", gap: 8, height: 60, width: 500 }}>
              <a href="#profile">{name}</a>
              <ConfirmPopover
                onConfirm={async () => {
                  setRuns((now) => now + 1);
                  await pause();
                  setNames((now) => now.filter((other) => other !== name));
                }}
              >
                <ConfirmPopoverTrigger render={<Button />}>Remove {name}</ConfirmPopoverTrigger>
                <ConfirmPopoverContent title={`Remove ${name}?`} action="Yes" />
              </ConfirmPopover>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
