import { Button, EditConflictDialog, type EditConflictField, EditNotice } from "glowyx-ui";
import { useState } from "react";

const people = [{ id: "ana", name: "Ana Silva" }];

const fields: EditConflictField[] = [
  {
    name: "text",
    label: "Text",
    base: "",
    mine: Array.from({ length: 30 }, (_, line) => `Line ${line + 1} of mine`).join("\n"),
    theirs: "Theirs is short",
  },
  { name: "title", label: "Title", base: "Plan", mine: "My plan", theirs: "Her plan" },
];

export function WhileTyping() {
  const [status, setStatus] = useState<"changed" | null>(null);
  return (
    <div style={{ padding: 24 }}>
      <EditNotice status={status} people={people} onReload={() => setStatus(null)} />
      <input aria-label="Title" onInput={() => setStatus("changed")} />
    </div>
  );
}

export function Narrow() {
  return (
    <div style={{ width: 280, display: "flex", flexDirection: "column", gap: 40 }}>
      <EditNotice status={null} />
      <div>Order 1042</div>
      <EditNotice
        variant="bar"
        status="locked"
        people={people}
        onRequest={() => {}}
        onTakeOver={() => {}}
      />
    </div>
  );
}

export function Conflict() {
  const [saved, setSaved] = useState("");
  return (
    <>
      <EditConflictDialog
        fields={fields}
        theirName="Ana"
        onResolve={(values) => setSaved(String(values.title))}
      >
        <Button>Compare</Button>
      </EditConflictDialog>
      <output>{saved}</output>
    </>
  );
}
