import { useTwoFingers } from "glowyx-ui";
import { useState } from "react";

/** A picture that is changed for a sharper one as soon as two fingers are on it. */
function Picture({ pan }: { pan?: boolean }) {
  const [calls, setCalls] = useState("");
  const [scale, setScale] = useState(1);
  const say = (word: string) => setCalls((before) => `${before} ${word}`.trim());
  const { fingerProps, active } = useTwoFingers({
    onStart: () => say("start"),
    onMove: (fingers) => setScale(fingers.scale),
    onEnd: () => say("end"),
    pan,
  });
  const picture = { display: "block", width: 200, height: 200, background: "tan" };
  return (
    <>
      <div {...fingerProps} data-testid="pad" style={{ ...fingerProps.style, width: 200 }}>
        {active ? <b style={picture}>Sharp</b> : <i style={picture}>Rough</i>}
      </div>
      <p data-testid="calls">{calls}</p>
      <p data-testid="scale">{scale.toFixed(1)}</p>
      <div style={{ height: 2000 }} />
    </>
  );
}

export const Swap = () => <Picture />;
export const Pan = () => <Picture pan />;
