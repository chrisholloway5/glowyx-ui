// A long page with a header that sticks, two locks of its own and a Dialog that locks by itself.
import { Dialog, DialogContent, DialogTitle, useScrollLock } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    set: (what: Partial<State>) => void;
  }
}

interface State {
  first: boolean;
  second: boolean;
  dialog: boolean;
  long: boolean;
}

function Page() {
  const [state, setState] = useState<State>({
    first: false,
    second: false,
    dialog: false,
    long: true,
  });
  window.set = (what) => setState((now) => ({ ...now, ...what }));
  useScrollLock(state.first);
  useScrollLock(state.second);
  return (
    <main style={{ height: state.long ? 3000 : 100 }}>
      <header data-testid="header" style={{ position: "sticky", top: 0, height: 40 }}>
        <span data-testid="end" style={{ float: "right" }}>
          End
        </span>
      </header>
      {state.first && (
        <div
          data-testid="panel"
          style={{
            position: "fixed",
            inset: "100px 100px auto",
            height: 200,
            overflowY: "auto",
            overscrollBehavior: "contain",
          }}
        >
          <div style={{ height: 800 }}>Long</div>
        </div>
      )}
      <Dialog open={state.dialog}>
        <DialogContent>
          <DialogTitle>Rooms</DialogTitle>
        </DialogContent>
      </Dialog>
    </main>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Page />);
