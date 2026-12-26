import {
  Confetti,
  type ConfettiProps,
  Dialog,
  DialogContent,
  DialogTitle,
  fireConfetti,
} from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

/**
 * A button that changes `fire`, and one below it that counts its presses. The empty element is for the
 * checks that all effects share: Confetti itself draws nothing where it stands.
 */
function Stage(props: Omit<ConfettiProps, "fire">) {
  const [order, setOrder] = useState(0);
  const [presses, setPresses] = useState(0);
  const [done, setDone] = useState(0);
  return (
    <main style={{ padding: 20 }}>
      <div data-glowyx-confetti="" />
      <button type="button" onClick={() => setOrder(order + 1)}>
        Order
      </button>
      <button type="button" onClick={() => setPresses(presses + 1)}>
        Pressed {presses}
      </button>
      <output>{`${done} over`}</output>
      <Confetti fire={order} onDone={() => setDone((count) => count + 1)} {...props} />
    </main>
  );
}

export const Order = () => <Stage />;
/** One colour, which no page has, and as many pieces as there may be. */
export const Red = () => (
  <Stage colors={["rgb(255, 0, 0)"]} count={400} shapes={["paper", "dot"]} />
);
export const Sides = () => <Stage preset="sides" colors={["rgb(255, 0, 0)"]} count={400} />;
export const Rain = () => <Stage preset="rain" colors={["rgb(255, 0, 0)"]} count={400} />;
export const Fireworks = () => <Stage preset="fireworks" colors={["rgb(255, 0, 0)"]} count={400} />;

/** Fires from the button in the corner, and takes the component with the button away. */
export function Leaves() {
  const ref = useRef<HTMLButtonElement>(null);
  const [isThere, setIsThere] = useState(true);
  return (
    <main style={{ height: 300 }}>
      {isThere ? (
        <button
          ref={ref}
          type="button"
          style={{ position: "fixed", right: 0, bottom: 0, width: 80, height: 40 }}
          onClick={() => {
            void fireConfetti({ from: ref, colors: ["rgb(255, 0, 0)"], count: 200 });
            setIsThere(false);
          }}
        >
          Leave
        </button>
      ) : (
        <h1>Thank you</h1>
      )}
    </main>
  );
}

/** The same press opens the browser's own modal dialog, whose backdrop hides the page. */
export function OverDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
    if (isOpen) ref.current?.showModal();
  }, [isOpen]);
  return (
    <main>
      <button
        type="button"
        onClick={() => {
          void fireConfetti({ colors: ["rgb(255, 0, 0)"], count: 400 });
          setIsOpen(true);
        }}
      >
        Order
      </button>
      <dialog
        ref={ref}
        style={{ width: "100vw", height: "100vh", maxWidth: "none", maxHeight: "none", border: 0 }}
      >
        <button type="button" onClick={() => ref.current?.close()}>
          Close
        </button>
      </dialog>
    </main>
  );
}

export function OverOurDialog() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <main>
      <button
        type="button"
        onClick={() => {
          setIsOpen(true);
          void fireConfetti({ colors: ["rgb(255, 0, 0)"], count: 400 });
        }}
      >
        Order
      </button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent style={{ width: 600, height: 400 }}>
          <DialogTitle>Order placed</DialogTitle>
        </DialogContent>
      </Dialog>
    </main>
  );
}
