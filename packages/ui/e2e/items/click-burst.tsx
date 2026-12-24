import { Button, ClickBurst, Toggle } from "glowyx-ui";
import { type CSSProperties, useState } from "react";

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
