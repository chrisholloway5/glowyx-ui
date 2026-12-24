// Text boxes with a handle, for resizable-textarea.spec.ts.
import { ResizableTextarea } from "glowyx-ui";

const lines = (count: number) =>
  Array.from({ length: count }, (_, i) => `Line ${i + 1}`).join("\n");

export function Plain() {
  return (
    <main style={{ width: 400, padding: 20 }}>
      <ResizableTextarea aria-label="Message" minRows={2} maxRows={10} />
      <p>What comes after it.</p>
    </main>
  );
}

export function WithFooter() {
  return (
    <main style={{ width: 400, padding: 20 }}>
      <ResizableTextarea
        aria-label="Message"
        minRows={2}
        defaultValue={lines(6)}
        footer="0 of 200"
      />
    </main>
  );
}

export function Grows() {
  return (
    <main style={{ width: 400, padding: 20 }}>
      <ResizableTextarea
        aria-label="Message"
        autoGrow
        minRows={2}
        maxRows={10}
        defaultValue={lines(6)}
      />
    </main>
  );
}

/** At the end of a long page, as a reply under a conversation. */
export function AtTheEnd() {
  return (
    <main style={{ width: 400 }}>
      <div style={{ height: 1500 }} />
      <ResizableTextarea aria-label="Message" autoGrow minRows={2} defaultValue={lines(8)} />
    </main>
  );
}
