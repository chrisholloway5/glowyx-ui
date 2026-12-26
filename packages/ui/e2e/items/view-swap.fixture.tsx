import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  ViewSwap,
  ViewSwapPanel,
  type ViewSwapProps,
} from "glowyx-ui";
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
/** Boxes that scroll and just hold their view, which goes from edge to edge. */
export function Boxes() {
  const [second, setSecond] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setSecond(!second)}>
        Turn
      </button>
      {(["slide", "rise", "zoom"] as const).flatMap((variant) =>
        (["auto", "tallest"] as const).map((height) => (
          <div
            key={`${variant} ${height}`}
            data-testid={`${variant} ${height}`}
            style={{ width: 300, height: 60, overflow: "auto" }}
          >
            <ViewSwap value={second ? 2 : 1} variant={variant} height={height} duration={20}>
              {[1, 2].map((name) => (
                <ViewSwapPanel key={name} value={name}>
                  <div style={{ height: 60, background: "rgb(0, 120, 80)" }}>View {name}</div>
                </ViewSwapPanel>
              ))}
            </ViewSwap>
          </div>
        )),
      )}
    </>
  );
}

/** Views with a margin of their own. */
export function Margins() {
  const [value, setValue] = useState("one");
  return (
    <>
      <button type="button" onClick={() => setValue("two")}>
        two
      </button>
      <ViewSwap value={value} duration={20}>
        {["one", "two"].map((name) => (
          <ViewSwapPanel key={name} value={name} style={{ marginBlock: 20 }}>
            <div style={{ height: heights[name] }}>{name}</div>
          </ViewSwapPanel>
        ))}
      </ViewSwap>
    </>
  );
}

/** In a part of the page that isn't shown at first, as in a window that is closed. */
export function OutOfSight() {
  const [value, setValue] = useState("one");
  const [shown, setShown] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setValue("two")}>
        two
      </button>
      <button type="button" onClick={() => setShown(true)}>
        Show
      </button>
      <div style={{ display: shown ? "block" : "none" }}>
        <ViewSwap value={value} duration={20}>
          {["one", "two"].map((name) => (
            <ViewSwapPanel key={name} value={name}>
              <div style={{ height: heights[name] }}>{name}</div>
            </ViewSwapPanel>
          ))}
        </ViewSwap>
      </div>
    </>
  );
}

/** A first view that a choice from a list ends. */
export function AfterAChoice() {
  const [country, setCountry] = useState<string | null>(null);
  return (
    <ViewSwap value={country ? "street" : "country"}>
      <ViewSwapPanel value="country">
        <Select value={country} onValueChange={setCountry}>
          <SelectTrigger aria-label="Country">
            <SelectValue placeholder="Choose" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Norway">Norway</SelectItem>
            <SelectItem value="Finland">Finland</SelectItem>
          </SelectContent>
        </Select>
      </ViewSwapPanel>
      <ViewSwapPanel value="street" data-testid="street">
        <input aria-label="Street" />
      </ViewSwapPanel>
    </ViewSwap>
  );
}

export function InADialog() {
  const [value, setValue] = useState("name");
  return (
    <Dialog>
      <DialogTrigger>Sign up</DialogTrigger>
      <DialogContent>
        <DialogTitle>Sign up</DialogTitle>
        <ViewSwap value={value} duration={20}>
          <ViewSwapPanel value="name" data-testid="name">
            <input aria-label="Name" />
            <button type="button" onClick={() => setValue("city")}>
              Go on
            </button>
          </ViewSwapPanel>
          <ViewSwapPanel value="city" data-testid="city">
            <input aria-label="City" />
            <button type="button" onClick={() => setValue("name")}>
              Go back
            </button>
          </ViewSwapPanel>
        </ViewSwap>
      </DialogContent>
    </Dialog>
  );
}
