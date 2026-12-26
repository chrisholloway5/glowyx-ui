import { ViewSwap, ViewSwapPanel, type ViewSwapProps } from "glowyx-ui";
import { type ReactNode, useState } from "react";

const names = ["one", "two", "three"];
const heights = { one: 100, two: 260, three: 160 } as Record<string, number>;

function Stage({
  inside,
  ...props
}: { inside?: (go: (name: string) => void) => ReactNode } & Omit<ViewSwapProps, "value">) {
  const [value, setValue] = useState("one");
  return (
    <>
      {names.map((name) => (
        <button key={name} type="button" onClick={() => setValue(name)}>
          {name}
        </button>
      ))}
      <ViewSwap value={value} {...props}>
        {names.map((name) => (
          <ViewSwapPanel key={name} value={name} data-testid={name}>
            <div style={{ height: heights[name], background: "rgb(0, 120, 80)" }}>
              {inside?.(setValue)}
            </div>
          </ViewSwapPanel>
        ))}
      </ViewSwap>
      <p data-testid="below">Below</p>
    </>
  );
}

export const Plain = () => <Stage />;
/** Slow enough to look at on the way. */
export const Slow = () => <Stage duration={20} />;
export const Tallest = () => (
  <Stage duration={20} height="tallest" inside={() => <a href="#a">The whole letter</a>} />
);
export const Inside = () => (
  <Stage
    inside={(go) => (
      <button type="button" onClick={() => go("two")}>
        Go on
      </button>
    )}
  />
);
/** As in a dialog: a box that scrolls, with the views from edge to edge. */
export const InABox = () => (
  <div data-testid="scroller" style={{ width: 300, height: 400, overflow: "auto" }}>
    <Stage duration={20} />
  </div>
);
