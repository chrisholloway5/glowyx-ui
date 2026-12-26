import {
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  SmoothList,
  SmoothListItem,
  type SmoothListProps,
} from "glowyx-ui";
import { type CSSProperties, useState } from "react";

const names = ["Oak", "Elm", "Ash", "Fir", "Yew", "Lime"];
const card: CSSProperties = {
  boxSizing: "border-box",
  height: 40,
  margin: 0,
  listStyle: "none",
  background: "Canvas",
  border: "1px solid",
};

/** The steps of a scene, one for each press on Change. Long, so that a test can look at the middle. */
function Stage({
  steps,
  wide = [],
  onItem,
  ...props
}: { steps: string[][]; wide?: number[]; onItem?: CSSProperties } & SmoothListProps) {
  const [step, setStep] = useState(0);
  const [settled, setSettled] = useState(0);
  return (
    <main style={{ padding: 20 }}>
      <button type="button" onClick={() => setStep(step + 1)}>
        Change
      </button>
      <output>{settled}</output>
      <SmoothList
        duration={1}
        onSettled={() => setSettled((count) => count + 1)}
        {...props}
        style={{ margin: 0, padding: 0, width: 300, listStyle: "none", ...props.style }}
      >
        {(steps[Math.min(step, steps.length - 1)] ?? []).map((name) => (
          <SmoothListItem
            key={name}
            data-testid={name}
            style={{
              ...card,
              ...onItem,
              ...(wide.includes(step) && name === "Oak" && { gridColumn: "span 2", height: 90 }),
            }}
          >
            <button type="button" style={{ color: "inherit" }}>
              {name}
            </button>
          </SmoothListItem>
        ))}
      </SmoothList>
      <p id="after">After the list</p>
    </main>
  );
}

const grid: CSSProperties = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 };

export const Sort = () => (
  <Stage steps={[names, [...names].reverse(), names]} style={{ ...grid, width: 300 }} />
);
/** Items with a width, a margin and a place of their own, in a list with a border that scrolls. */
export const Filter = () => (
  <Stage
    steps={[names, ["Oak", "Fir"], names]}
    variant="zoom"
    onItem={{ width: "50%", margin: "0 0 10px 30px" }}
    style={{ border: "5px solid", height: 260, overflow: "auto" }}
  />
);
export const Size = () => <Stage steps={[names, names, names]} wide={[1]} size style={grid} />;
export const Emptying = () => (
  <Stage steps={[["Oak", "Elm"], [], ["Oak"]]} empty={<li style={card}>Nothing here</li>} />
);
/** Items with a menu that takes them out. */
export const Menus = () => {
  const [left, setLeft] = useState(names.slice(0, 3));
  return (
    <SmoothList>
      {left.map((name) => (
        <SmoothListItem key={name}>
          <button type="button">{name}</button>
          <Menu>
            <MenuTrigger>{`More on ${name}`}</MenuTrigger>
            <MenuContent>
              <MenuItem onClick={() => setLeft(left.filter((other) => other !== name))}>
                Remove
              </MenuItem>
            </MenuContent>
          </Menu>
        </SmoothListItem>
      ))}
    </SmoothList>
  );
};
/** A long list between other things, whose first items go to its end. */
export const Long = () => {
  const many = Array.from({ length: 60 }, (_, i) => `Tree ${i}`);
  return <Stage steps={[many, [...many.slice(1), "Tree 0"], [...many].reverse()]} />;
};
