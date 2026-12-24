import { useScrollState } from "glowyx-ui";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

function Answers({ name, ...options }: { name: string } & Parameters<typeof useScrollState>[0]) {
  const { subscribe, atStart, atEnd, direction, overflowing } = useScrollState(options);
  const progress = useRef<HTMLSpanElement>(null);
  useEffect(
    () =>
      subscribe((at) => {
        if (progress.current) progress.current.textContent = at.toFixed(2);
      }),
    [subscribe],
  );
  return (
    <p data-testid={`${name}-says`}>
      {[atStart && "start", atEnd && "end", overflowing && "more", direction]
        .filter(Boolean)
        .join(" ")}{" "}
      <span ref={progress} />
    </p>
  );
}

const area: CSSProperties = { width: 200, height: 100, overflow: "auto" };

function Areas() {
  const list = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const chat = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState(2);
  const [above, setAbove] = useState(0);
  return (
    <>
      <div style={{ position: "fixed", insetInlineEnd: 0, top: 0 }}>
        <Answers name="page" />
        <Answers name="list" target={list} />
        <Answers name="row" target={row} axis="x" />
        <Answers name="chat" target={chat} />
        <button type="button" onClick={() => setItems(items + 18)}>
          Add at the end
        </button>
        <button type="button" onClick={() => setAbove(above + 80)}>
          Add above
        </button>
      </div>
      <div ref={list} data-testid="list" style={area}>
        <div style={{ height: above, overflowAnchor: "none" }} />
        {Array.from({ length: items }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: they are only added at the end
          <div key={index} style={{ height: 20 }}>
            {index}
          </div>
        ))}
      </div>
      <div ref={row} data-testid="row" style={area}>
        <div style={{ width: 600, height: 20 }} />
      </div>
      <div
        ref={chat}
        data-testid="chat"
        style={{ ...area, display: "flex", flexDirection: "column-reverse" }}
      >
        <div style={{ height: 500, flexShrink: 0 }} />
      </div>
      <div style={{ height: 2000 }} />
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Areas />);
