// A log that grows and drops lines, for log-viewer.spec.ts.
import { type LogEntry, LogToolbar, LogViewer } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const line = (n: number): LogEntry => ({
  id: String(n),
  level: n % 50 === 3 ? "error" : "info",
  // Every seventh wraps, so that heights differ.
  text: n % 7 === 0 ? `line ${n} ${"and more words ".repeat(20)}` : `line ${n}`,
});

function Page() {
  const [{ from, to }, set] = useState({ from: 0, to: 2000 });
  const lines = Array.from({ length: to - from }, (_, index) => line(from + index));
  return (
    <>
      <button type="button" onClick={() => set({ from, to: to + 10 })}>
        Add ten
      </button>
      <button type="button" onClick={() => set({ from: from + 100, to: to + 100 })}>
        Drop and add
      </button>
      <LogViewer label="Server" lines={lines} wrap height={300} dropped={from}>
        <LogToolbar />
      </LogViewer>
    </>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
