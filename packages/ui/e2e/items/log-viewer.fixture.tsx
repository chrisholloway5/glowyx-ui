// Two logs for log-viewer.spec.ts: one that grows and drops lines by buttons, and one that the test feeds.
import { type LogEntry, LogToolbar, LogViewer, useLogBuffer } from "glowyx-ui";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    /** Adds the lines from one number to another, or these texts. */
    add: (from: number, to: number) => void;
    push: (lines: string[]) => void;
  }
}

const line = (n: number): LogEntry => ({
  id: String(n),
  level: n % 50 === 3 ? "error" : "info",
  // Every seventh is long, and wraps where lines do, so that heights differ.
  text: n % 7 === 0 ? `line ${n} ${"and more words ".repeat(20)}` : `line ${n}`,
});
const lines = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, index) => line(from + index));

function Page() {
  const [{ from, to }, set] = useState({ from: 0, to: 2000 });
  const [live, setLive] = useState(false);
  if (live) return <Live />;
  return (
    <>
      <button type="button" onClick={() => setLive(true)}>
        Live log
      </button>
      <button type="button" onClick={() => set({ from, to: to + 10 })}>
        Add ten
      </button>
      <button type="button" onClick={() => set({ from: from + 100, to: to + 100 })}>
        Drop and add
      </button>
      <LogViewer label="Server" lines={lines(from, to)} defaultWrap height={300} dropped={from}>
        <LogToolbar />
      </LogViewer>
    </>
  );
}

function Live() {
  const log = useLogBuffer({ limit: 1000 });
  const { push } = log;
  useEffect(() => {
    window.add = (from, to) => push(lines(from, to));
    window.push = push;
  }, [push]);
  return (
    <LogViewer label="Server" lines={log.lines} dropped={log.dropped} height={300}>
      <LogToolbar />
    </LogViewer>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
