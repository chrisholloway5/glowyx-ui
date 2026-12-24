import { type ReactNode, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
// The hook isn't exported: only the effects use it.
import { type PointerFollowOptions, usePointerFollow } from "../../src/hooks/use-pointer-follow.js";

/** A card with a dot where the light is, and the light's presence in `data-presence`. */
function Lit({
  name,
  tilt = 0,
  options,
  children,
}: {
  name: string;
  /** How far the card itself turns at its edges, in degrees. */
  tilt?: number;
  options?: PointerFollowOptions;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLElement>(null);
  usePointerFollow(
    ref,
    ({ x, y, presence, box }) => {
      const card = ref.current;
      if (!card || !dot.current) return;
      card.dataset.presence = String(presence);
      card.dataset.least = String(Math.min(presence, Number(card.dataset.least ?? 1)));
      dot.current.style.translate = `${x}px ${y}px`;
      if (tilt) {
        const turn = (at: number, size: number) => (at / size - 0.5) * 2 * tilt * presence;
        card.style.transform = `perspective(900px) rotateX(${-turn(y, box.height)}deg) rotateY(${turn(x, box.width)}deg)`;
      }
    },
    options,
  );
  return (
    <div
      ref={ref}
      data-testid={name}
      style={{ position: "relative", width: 300, height: 200, background: "#ddd" }}
    >
      <i
        ref={dot}
        data-testid={`${name}-light`}
        style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}
      />
      {children}
    </div>
  );
}

const focus = { focus: true };

function App() {
  const [notice, setNotice] = useState(false);
  const [offer, setOffer] = useState(true);
  const [error, setError] = useState(false);
  return (
    <main style={{ padding: 40, display: "grid", gap: 24 }}>
      <button type="button" onClick={() => setNotice(true)}>
        Notice
      </button>
      {notice && <p style={{ height: 90, margin: 0 }}>Something new above the cards</p>}
      <Lit name="card" />
      <Lit name="tilted" tilt={12} />
      <Lit name="list" options={focus}>
        {/* Not positioned, so it is nobody's offset parent. */}
        <div style={{ height: 150, overflow: "auto" }}>
          {["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"].map((item) => (
            <button key={item} type="button" style={{ display: "block", height: 40, width: 200 }}>
              {item}
            </button>
          ))}
        </div>
      </Lit>
      <Lit name="offer" options={focus}>
        {offer && (
          <button type="button" onClick={() => setOffer(false)}>
            Dismiss
          </button>
        )}
      </Lit>
      <Lit name="form" options={focus}>
        {error && <p style={{ height: 80, margin: 0 }}>Enter a full address</p>}
        <input
          aria-label="Email"
          onKeyDown={(event) => event.key === "Enter" && setError(true)}
          style={{ display: "block", height: 30 }}
        />
      </Lit>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
