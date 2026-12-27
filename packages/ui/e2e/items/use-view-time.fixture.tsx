import { useViewTime } from "glowyx-ui";
import { useRef } from "react";

/** Two screens apart: a word at the top, and the piece that is looked at. */
export function Page() {
  const piece = useRef<HTMLDivElement>(null);
  const seconds = useViewTime(piece, {
    idleAfter: Number.POSITIVE_INFINITY,
    onTime: (ms) => sessionStorage.setItem("seen", String(ms)),
  });
  return (
    <>
      <output style={{ position: "fixed", top: 0 }}>{seconds}</output>
      <div style={{ height: "200vh" }}>The top</div>
      <div ref={piece} style={{ height: 200 }}>
        The piece
      </div>
    </>
  );
}
