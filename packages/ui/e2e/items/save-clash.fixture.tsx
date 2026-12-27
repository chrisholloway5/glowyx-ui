import { Input, SaveClash } from "glowyx-ui";
import { useState } from "react";

const long = "Averyveryveryveryveryverylongwordwithoutanyspaceatallinitwhatsoever";

export function Narrow() {
  return (
    <div style={{ width: 280 }}>
      <SaveClash
        their={{ name: "Ben" }}
        fields={[
          { name: "a", label: "Title", base: "Plan", mine: long, theirs: "Short" },
          { name: "b", label: "Owner", base: "Ana", mine: "Mia", theirs: "Ben" },
        ]}
        onResolve={() => {}}
      />
    </div>
  );
}

export function Again() {
  const [theirs, setTheirs] = useState("Short");
  return (
    <div style={{ width: 320, padding: 24 }}>
      <SaveClash
        their={{ name: "Ben", at: "2026-05-05T14:20:00Z" }}
        fields={[
          {
            name: "title",
            label: "Title",
            base: "Plan",
            mine: "Summer plan",
            theirs,
            edit: ({ value, onValueChange }) => (
              <Input
                aria-label="New title"
                value={String(value)}
                onChange={(event) => onValueChange(event.target.value)}
              />
            ),
          },
        ]}
        onResolve={({ title }) => {
          document.body.dataset.saved = String(title);
        }}
      />
      {/* The other person's doing: nobody presses anything here. */}
      <div data-testid="again" onPointerEnter={() => setTheirs("Shorter")}>
        Ben saves again
      </div>
    </div>
  );
}
