import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Marquee,
  type MarqueeProps,
} from "glowyx-ui";
import { type ReactNode, useState } from "react";

const names = ["Halden", "Fernmoor", "Quillet", "Ostrava", "Pikework", "Lumenry", "Tarnholt"];
const links = names.map((name) => (
  <a key={name} href={`#${name}`} style={{ padding: 4 }}>
    {name}
  </a>
));
const words = names.map((name) => <span key={name}>{name} ships with us</span>);

function Row({ children, ...props }: MarqueeProps & { children: ReactNode }) {
  const [paused, setPaused] = useState(false);
  const [reverse, setReverse] = useState(false);
  return (
    <main>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <Marquee {...props} paused={paused} reverse={reverse}>
        {children}
      </Marquee>
      <button type="button" onClick={() => setReverse(!reverse)}>
        Turn
      </button>
    </main>
  );
}

export const Links = () => <Row>{links}</Row>;
export const Words = () => <Row>{words}</Row>;
/** One press stops the row, turns it round, or starts it again the other way. */
export function Both() {
  const [turned, setTurned] = useState(false);
  return (
    <main>
      <button type="button" onClick={() => setTurned(!turned)}>
        {turned ? "Go on" : "Stop and turn"}
      </button>
      <Marquee paused={turned} reverse={turned}>
        {words}
      </Marquee>
      <p>Below</p>
    </main>
  );
}
/** The caller's own border and padding must not shift the row. */
export const Bordered = () => <Row style={{ border: "4px solid", paddingInline: 16 }}>{words}</Row>;
/** Buttons, because Safari's Tab key skips links. */
export const Buttons = () => (
  <Row>
    {names.map((name) => (
      <button key={name} type="button">
        {name}
      </button>
    ))}
  </Row>
);
/** What a dialog holds is inside the row for React, and outside it for the pointer. */
export const Dialogs = () => (
  <Row>
    {names.map((name) => (
      <Dialog key={name}>
        <DialogTrigger>{name}</DialogTrigger>
        <DialogContent>
          <DialogTitle>About {name}</DialogTitle>
        </DialogContent>
      </Dialog>
    ))}
  </Row>
);
/** A slide or a preview that is drawn larger or smaller than it is laid out. */
function Scaled({ scale, children }: { scale: number; children: ReactNode }) {
  return (
    <div style={{ width: 600, transform: `scale(${scale})`, transformOrigin: "0 0" }}>
      <Row>{children}</Row>
    </div>
  );
}
const two = words.slice(0, 2);
export const Larger = () => <Scaled scale={1.5}>{two}</Scaled>;
export const Smaller = () => <Scaled scale={0.5}>{two}</Scaled>;
export const SmallerButtons = () => (
  <Scaled scale={0.5}>
    {names.map((name) => (
      <button key={name} type="button" style={{ width: 200 }}>
        {name}
      </button>
    ))}
  </Scaled>
);
/** One item wider than the window, with something to reach at its far end. */
export const Wide = () => (
  <Row>
    <div style={{ display: "flex", justifyContent: "space-between", width: 700 }}>
      <button type="button">First</button>
      <button type="button">Last</button>
    </div>
  </Row>
);
/** The row starts below the fold, in a parent that would grow with it. */
export const Below = () => (
  <main>
    <button type="button">Start</button>
    <div style={{ height: "150vh" }} />
    <div style={{ display: "grid" }}>
      <Marquee>
        {names.map((name) => (
          <button key={name} type="button">
            {name}
          </button>
        ))}
      </Marquee>
    </div>
  </main>
);

/** A column of cards of different heights. */
function Column({ children, ...props }: MarqueeProps) {
  return (
    <div style={{ width: 240 }}>
      <Row orientation="vertical" gap={16} style={{ height: 300 }} {...props}>
        {children ??
          names.map((name, i) => (
            <button key={name} type="button" style={{ height: 40 + 10 * i }}>
              {name}
            </button>
          ))}
      </Row>
    </div>
  );
}
export const Down = () => <Column />;
export const DownWords = () => <Column>{words}</Column>;
/** Nothing here gives the column a height, so it must not grow by its own repeats. */
export const NoHeight = () => <Column style={{}} />;
/** One column is as high as the row of the grid, which the other one makes. */
export const Beside = () => (
  <main style={{ display: "grid", gridTemplateColumns: "200px 200px" }}>
    <div style={{ height: 260 }}>Something of its own height</div>
    <Marquee orientation="vertical">{words}</Marquee>
  </main>
);
