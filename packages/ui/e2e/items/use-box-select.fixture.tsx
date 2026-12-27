import { useBoxSelect } from "glowyx-ui";
import { useState } from "react";

const names = Array.from({ length: 40 }, (_, i) => `${i + 1}`);

function Files({ width = 300, height = 300 }: { width?: number; height?: number }) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [ends, setEnds] = useState("");
  const { rect, boxProps } = useBoxSelect({
    onSelect: setChosen,
    onEnd: ({ canceled }) => setEnds(canceled ? "canceled" : "ended"),
  });
  return (
    <>
      <div
        {...boxProps}
        data-testid="area"
        style={{
          ...boxProps.style,
          position: "relative",
          overflow: "auto",
          border: "5px solid",
          width,
          height,
        }}
      >
        <div
          style={{ display: "grid", gridTemplateColumns: "repeat(4, 60px)", gap: 40, padding: 40 }}
        >
          {names.map((name) => (
            <div key={name} data-id={name} style={{ height: 60, background: "#ccd" }}>
              {name}
            </div>
          ))}
        </div>
        {rect && (
          <div
            data-testid="box"
            style={{
              position: "absolute",
              outline: "1px solid",
              pointerEvents: "none",
              left: rect.x,
              top: rect.y,
              width: rect.width,
              height: rect.height,
            }}
          />
        )}
      </div>
      <output>{chosen.join(" ")}</output>
      <p>{ends}</p>
    </>
  );
}

export function Page() {
  return <Files />;
}

export function Rtl() {
  return (
    <div dir="rtl">
      <Files />
    </div>
  );
}

/** The area is as tall as all its files, so what is around it scrolls down, and it only sideways. */
export function Nested() {
  return (
    <div data-testid="around" style={{ width: 400, height: 300, overflow: "auto" }}>
      <Files height={1100} />
    </div>
  );
}

/** Nothing but the page itself scrolls. */
export function Tall() {
  return <Files width={500} height={1100} />;
}
