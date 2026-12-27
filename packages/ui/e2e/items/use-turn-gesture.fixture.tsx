import { useTurnGesture } from "glowyx-ui";
import { useRef, useState } from "react";

/** A picture that is turned about its middle, in a page that is longer than the window. */
export function Picture() {
  const [angle, setAngle] = useState(0);
  const [calls, setCalls] = useState("");
  const from = useRef(0);
  const say = (word: string) => setCalls((before) => `${before} ${word}`.trim());
  const { turnProps, turning } = useTurnGesture({
    onStart: () => {
      from.current = angle;
      say("start");
    },
    onTurn: ({ turned }) => setAngle(from.current + turned),
    onEnd: ({ canceled }) => {
      say(canceled ? "canceled" : "end");
      if (canceled) setAngle(from.current);
    },
  });
  return (
    <>
      <div
        {...turnProps}
        data-testid="picture"
        style={{ ...turnProps.style, width: 200, height: 200, rotate: `${angle}deg` }}
      >
        <a href="#elsewhere" style={{ display: "block", height: 200, background: "tan" }}>
          Plan
        </a>
      </div>
      <p data-testid="angle">{Math.round(angle)}</p>
      <p data-testid="calls">{calls}</p>
      <p data-testid="turning">{String(turning)}</p>
      <div style={{ height: 2000 }} />
    </>
  );
}
