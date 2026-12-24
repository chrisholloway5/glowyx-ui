// Windows made of the shared frame, each in a room of its own height: overlay-frame.spec.ts scrolls them.
// The line that a scrolled body shows is switched here as useOverlayBody will do it in the components.
import { Button, Input } from "glowyx-ui";
import { type CSSProperties, type ReactNode, type UIEvent, useCallback, useState } from "react";
import { createRoot } from "react-dom/client";
import { overlayFrameClasses as frame } from "../../src/lib/overlay-frame.js";

const surface = "w-full rounded-xl bg-popover text-popover-foreground forced-colors:border";
const lines = Array.from({ length: 100 }, (_, i) => `Line ${i + 1}`);
const fields = ["Name", "Email", "Phone", "Street", "City", "Postcode", "Country", "Notes"];

interface RoomProps {
  name: string;
  height: number;
  divided?: boolean;
  /** Without a head and a foot. */
  bare?: boolean;
  children: ReactNode;
}

function Room({ name, height, divided, bare, children }: RoomProps) {
  const [more, setMore] = useState({ above: false, below: false });
  const measure = useCallback((body: HTMLElement | null) => {
    if (!body) return;
    const { scrollTop, scrollHeight, clientHeight } = body;
    setMore({ above: scrollTop > 1, below: scrollHeight - clientHeight - scrollTop > 1 });
  }, []);
  const room: CSSProperties = { height, width: 360, margin: 8 };
  return (
    <div data-slot="room" data-testid={name} className={frame.room} style={room}>
      <div data-slot="window" className={`${surface} ${frame.window}`}>
        {!bare && (
          <div data-slot="head" className={`${frame.head} ${divided ? frame.headDivided : ""}`}>
            Delivery address
          </div>
        )}
        <form style={{ display: "contents" }}>
          <div
            ref={measure}
            data-slot="body"
            data-more-above={more.above ? "" : undefined}
            data-more-below={more.below ? "" : undefined}
            className={frame.body}
            onScroll={(event: UIEvent<HTMLElement>) => measure(event.currentTarget)}
          >
            {children}
          </div>
          {!bare && (
            <div data-slot="foot" className={`${frame.foot} ${divided ? frame.footDivided : ""}`}>
              <Button>Save</Button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

const text = lines.map((line) => <p key={line}>{line}</p>);

function App() {
  return (
    <main>
      <Room name="long" height={420}>
        {text}
      </Room>
      <Room name="short" height={420}>
        One line
      </Room>
      <Room name="fields" height={420}>
        {fields.map((label) => (
          <label key={label} style={{ display: "block", marginBottom: 12 }}>
            {label}
            <Input />
          </label>
        ))}
      </Room>
      <Room name="low" height={200}>
        {text}
      </Room>
      <Room name="divided" height={420} divided>
        {text}
      </Room>
      <Room name="bare" height={420} bare>
        One line
      </Room>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
