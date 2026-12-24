import { useLayoutMotion } from "glowyx-ui";
import { type CSSProperties, type ReactNode, useRef, useState } from "react";

const card: CSSProperties = {
  boxSizing: "border-box",
  width: 200,
  height: 40,
  margin: 0,
  background: "Canvas",
};

function Stage({
  size,
  style,
  children,
}: {
  size?: boolean;
  style?: CSSProperties;
  children: (step: number) => ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const measure = useLayoutMotion(ref, { duration: 1000, size });
  const [step, setStep] = useState(0);
  return (
    <main>
      <button
        type="button"
        onClick={() => {
          measure();
          setStep(step + 1);
        }}
      >
        Change
      </button>
      <div ref={ref} style={{ width: 220, ...style }}>
        {children(step)}
      </div>
    </main>
  );
}

const names = ["Oak", "Elm", "Ash", "Yew"];
const turned = (step: number) => (step % 2 ? [...names].reverse() : names);
const cards = (list: string[]) =>
  list.map((name) => (
    <p key={name} data-motion-key={name} style={card}>
      {name}
    </p>
  ));

export const List = () => <Stage>{(step) => cards(turned(step))}</Stage>;
/** Without scroll anchoring, by which Chromium scrolls after an item that moved. */
export const Scroller = () => (
  <Stage style={{ height: 100, overflow: "auto", overflowAnchor: "none" }}>
    {(step) => cards(turned(step))}
  </Stage>
);
export const Smaller = () => (
  <div style={{ transform: "scale(0.5)", transformOrigin: "0 0" }}>
    <Stage>{(step) => cards(turned(step))}</Stage>
  </div>
);
/** Two groups change places, and each has cards with keys of their own. */
export const Groups = () => (
  <Stage>
    {(step) =>
      (step % 2 ? ["South", "North"] : ["North", "South"]).map((group) => (
        <section key={group} data-motion-key={group}>
          <p data-motion-key={`${group} card`} style={card}>
            {group}
          </p>
        </section>
      ))
    }
  </Stage>
);
/** A card that opens. Its words keep their shape. */
export const Opening = () => (
  <Stage size>
    {(step) => (
      <section
        data-motion-key="card"
        style={{ width: step % 2 ? 200 : 100, height: step % 2 ? 160 : 40, overflow: "hidden" }}
      >
        <div data-motion-steady="" style={{ padding: 8 }}>
          <b style={{ display: "inline-block", width: 60, height: 20 }}>Words</b>
        </div>
      </section>
    )}
  </Stage>
);
