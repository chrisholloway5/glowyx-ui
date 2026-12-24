import { Button, ClickBurst, Toggle } from "glowyx-ui";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";

/** One width, so that a new label moves neither the button nor the burst. */
function Counting() {
  const [count, setCount] = useState(0);
  return (
    <ClickBurst>
      <Button variant="outline" style={{ width: 120 }} onClick={() => setCount(count + 1)}>
        Saved {count}
      </Button>
    </ClickBurst>
  );
}

export const Save = () => (
  <main style={{ padding: 120 }}>
    <Counting />
  </main>
);

const corner: CSSProperties = { position: "absolute", right: 0, bottom: 0 };
/** One button in the corner of a page that just fits its window, and one in the corner of a panel that just fits its content. */
export const Corners = () => (
  <main style={{ position: "relative", height: "100vh" }}>
    <div
      data-testid="panel"
      style={{ position: "relative", width: 300, height: 150, overflow: "auto" }}
    >
      <div style={corner}>
        <Counting />
      </div>
    </div>
    <div style={corner} data-testid="page">
      <Counting />
    </div>
  </main>
);

const clip: CSSProperties = { overflow: "hidden", width: 40, height: 40 };
const Clipped = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <main style={{ padding: 120 }}>
    <div style={{ ...clip, ...style }}>{children}</div>
  </main>
);

/** A modal dialog whose place in the markup is a small card that clips. */
export function NativeDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  return (
    <Clipped>
      <dialog ref={ref}>
        <Counting />
      </dialog>
    </Clipped>
  );
}

export const Fixed = () => (
  <Clipped>
    <div style={{ position: "fixed", right: 200, bottom: 200 }}>
      <Counting />
    </div>
  </Clipped>
);

/** Placed from the page and not from the card, which has no position. */
export const Absolute = () => (
  <Clipped>
    <div style={{ position: "absolute", left: 400, top: 300 }}>
      <Counting />
    </div>
  </Clipped>
);

export const Inline = () => (
  <main style={{ padding: 120 }}>
    <span style={{ overflow: "hidden" }}>
      <Counting />
    </span>
  </main>
);

export const Contents = () => (
  <Clipped style={{ display: "contents" }}>
    <Counting />
  </Clipped>
);

/** A fixed panel that scrolls, with the button in its corner. */
export const FixedPanel = () => (
  <main>
    <div
      data-testid="panel"
      style={{ position: "fixed", left: 200, top: 200, width: 300, height: 150, overflow: "auto" }}
    >
      <div style={corner}>
        <Counting />
      </div>
    </div>
  </main>
);

export const Label = () => (
  <main style={{ padding: 120 }}>
    <ClickBurst>
      <label>
        <input type="checkbox" /> Send me news
      </label>
    </ClickBurst>
  </main>
);

export function Like() {
  const [liked, setLiked] = useState(false);
  return (
    <main style={{ padding: 120 }}>
      <ClickBurst enabled={!liked}>
        <Toggle aria-label="Like" pressed={liked} onPressedChange={setLiked}>
          <svg aria-hidden="true" width="16" height="16" />
        </Toggle>
      </ClickBurst>
    </main>
  );
}
