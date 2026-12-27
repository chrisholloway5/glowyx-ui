// A long page with a header that sticks, two locks of its own, one of a box in it, and a Dialog that
// locks by itself.
import { Dialog, DialogContent, DialogTitle, useScrollLock } from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    set: (what: Partial<State>) => void;
  }
}

interface State {
  first: boolean;
  second: boolean;
  box: boolean;
  dialog: boolean;
  long: boolean;
}

function Page() {
  const [state, setState] = useState<State>({
    first: false,
    second: false,
    box: false,
    dialog: false,
    long: true,
  });
  window.set = (what) => setState((now) => ({ ...now, ...what }));
  useScrollLock(state.first);
  useScrollLock(state.second);
  const box = useRef<HTMLDivElement>(null);
  useScrollLock(state.box, { target: box });
  return (
    <main style={{ height: state.long ? 3000 : 100 }}>
      <header data-testid="header" style={{ position: "sticky", top: 0, height: 40 }}>
        <span data-testid="end" style={{ float: "right" }}>
          End
        </span>
      </header>
      <div
        ref={box}
        data-testid="box"
        style={{
          position: "absolute",
          top: 60,
          left: 400,
          width: 200,
          height: 100,
          boxSizing: "border-box",
          border: "2px solid",
          padding: 4,
          overflowY: "auto",
        }}
      >
        <div data-testid="inside" style={{ height: 400 }} />
      </div>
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
