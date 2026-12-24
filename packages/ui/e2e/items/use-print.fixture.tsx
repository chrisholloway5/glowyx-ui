import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "glowyx-ui";
import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { type UsePrintOptions, usePrint } from "../../src/hooks/use-print.js";

declare global {
  interface Window {
    /** Prints the part with this name. The page stays as the dialog would find it. */
    printPart: (name: string, options?: UsePrintOptions) => Promise<void>;
  }
}

window.print = () => {};

const parts: Record<string, (options?: UsePrintOptions) => Promise<void>> = {};
window.printPart = async (name, options) => parts[name]?.(options);

/** A ref and a print function of its own for each part. */
function usePart<E extends HTMLElement>(name: string) {
  const ref = useRef<E>(null);
  const options = useRef<UsePrintOptions>({});
  // Read when it prints, so that a test can say them.
  const { print } = usePrint(ref, {
    get title() {
      return options.current.title;
    },
    get page() {
      return options.current.page;
    },
    get margin() {
      return options.current.margin;
    },
    get light() {
      return options.current.light;
    },
  });
  useEffect(() => {
    parts[name] = (next = {}) => {
      options.current = next;
      return print();
    };
  }, [name, print]);
  return ref;
}

/** Forty rows of 60px in a box that scrolls, in a layout as an app has it. The last row is green. */
function List() {
  const ref = usePart<HTMLUListElement>("list");
  return (
    <ul ref={ref} data-testid="list" style={{ height: 200, overflow: "auto", padding: 0 }}>
      {Array.from({ length: 40 }, (_, row) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: they never move.
        <li key={row} style={{ height: 60, color: row === 39 ? "#10a010" : "#1010a0" }}>
          Row {row + 1}
        </li>
      ))}
    </ul>
  );
}

function Tag() {
  const ref = usePart<HTMLDivElement>("label");
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    context.fillStyle = "#a010a0";
    context.fillRect(0, 0, 50, 50);
  }, []);
  return (
    <div style={{ fontSize: 30 }}>
      Bare words before
      <div ref={ref} data-testid="label" style={{ color: "var(--foreground)" }}>
        <p style={{ height: 300, margin: 0 }}>A label</p>
        <canvas ref={canvas} width={50} height={50} data-testid="canvas" />
        <input aria-label="Name" />
      </div>
      Bare words after
    </div>
  );
}

/** Only for paper: on the screen nobody sees it. */
function PaperOnly() {
  const ref = usePart<HTMLDivElement>("paper");
  return (
    <div style={{ display: "none" }}>
      <div ref={ref} data-testid="paper" style={{ color: "#10a0a0" }}>
        <p style={{ height: 300, margin: 0 }}>Shelf 7</p>
      </div>
    </div>
  );
}

function InDialog() {
  const ref = usePart<HTMLDivElement>("ticket");
  return (
    <Dialog>
      <DialogTrigger>Open</DialogTrigger>
      <DialogContent>
        <DialogTitle>Your ticket</DialogTitle>
        <div ref={ref} data-testid="ticket" style={{ color: "#a05010" }}>
          Seat 12
        </div>
      </DialogContent>
    </Dialog>
  );
}

function App() {
  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden", color: "#a01010" }}>
      <nav data-testid="menu" style={{ position: "fixed", insetInlineEnd: 0 }}>
        Menu
      </nav>
      <main id="scroller" style={{ flex: 1, overflow: "auto", transform: "translateX(40px)" }}>
        <h1>Orders</h1>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", contain: "layout" }}>
          <List />
          <p>Beside it</p>
        </div>
        <Tag />
        <PaperOnly />
        <InDialog />
        <div style={{ height: 2000 }} />
      </main>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
