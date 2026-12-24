import { SaveStatus, useAutosave } from "glowyx-ui";
import { useRef, useState } from "react";

/** The first save fails, and later ones come through. What was sent stands below. */
export function Name() {
  const [name, setName] = useState("Ada");
  const [sent, setSent] = useState<string[]>([]);
  const tries = useRef(0);
  const { status, savedAt, retry } = useAutosave({
    value: name,
    save: async (value) => {
      tries.current += 1;
      setSent((last) => [...last, value]);
      await new Promise((resolve) => setTimeout(resolve, 1300));
      if (tries.current === 1) throw new Error("500");
    },
    delay: 60_000,
    shouldRetry: () => false,
  });
  return (
    <>
      <input aria-label="Name" value={name} onChange={(event) => setName(event.target.value)} />
      <button type="button">Next</button>
      <SaveStatus status={status} savedAt={savedAt} onRetry={retry} />
      <output>{sent.join(", ")}</output>
    </>
  );
}

/** Every state in the place that the icon alone keeps. */
export function Icons() {
  return (
    <>
      {(["idle", "pending", "saved", "error", "offline"] as const).map((status) => (
        <p key={status} style={{ display: "flex" }}>
          <SaveStatus variant="icon" status={status} onRetry={() => {}} />
          <span>{status}</span>
        </p>
      ))}
    </>
  );
}
