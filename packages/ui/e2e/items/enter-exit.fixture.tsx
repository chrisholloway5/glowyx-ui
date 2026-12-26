import { EnterExit, type EnterExitProps } from "glowyx-ui";
import { useState } from "react";

const variants = ["fade", "rise", "drop", "zoom", "slide", "blur"] as const;

/** One of each. Slow, so that a test can stop it on the way. */
function All(props: Partial<EnterExitProps>) {
  const [show, setShow] = useState(true);
  const [gone, setGone] = useState(0);
  return (
    <div style={{ padding: 40 }}>
      <button type="button" onClick={() => setShow(!show)}>
        Switch
      </button>
      <output>{gone}</output>
      {variants.map((variant) => (
        <EnterExit
          key={variant}
          show={show}
          variant={variant}
          duration={0.4}
          onExited={() => setGone((now) => now + 1)}
          style={{ width: 200, height: 40 }}
          {...props}
        >
          {show && `Here by ${variant}`}
        </EnterExit>
      ))}
    </div>
  );
}

export const Variants = () => <All />;
export const Kept = () => <All keepMounted />;
/** So slow that hardly anything changes between two frames. */
export const Slow = () => <All duration={6} />;

export function Hint() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button type="button">Before</button>
      <EnterExit show={open} duration={0.4}>
        <button type="button" onClick={() => setOpen(false)}>
          Got it
        </button>
      </EnterExit>
      <button type="button">After</button>
    </>
  );
}

/** In a tab that isn't open, where nothing is drawn. */
export function Undrawn() {
  const [show, setShow] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setShow(!show)}>
        Switch
      </button>
      <div style={{ display: "none" }}>
        <EnterExit show={show} duration={60}>
          Unseen
        </EnterExit>
      </div>
    </>
  );
}
