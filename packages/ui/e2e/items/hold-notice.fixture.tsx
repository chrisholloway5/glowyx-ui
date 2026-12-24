// The scenes of Hold Notice, each in a state of its own. The clock starts when the page does.

import { useEffect, useState } from "react";
import { HoldNotice, type HoldNoticeProps } from "../../src/components/ui/hold-notice.js";

const SECOND = 1000;
const MINUTE = 60 * SECOND;

const column = { display: "grid", gap: 16, maxWidth: 640, minWidth: 0 } as const;

/** Ends so long after the page has opened. */
function Hold({ left, ...props }: Partial<HoldNoticeProps> & { left: number }) {
  const [until, setUntil] = useState<number | null>(null);
  useEffect(() => setUntil(Date.now() + left), [left]);
  return (
    <HoldNotice
      until={until}
      what="Your 2 seats"
      timeZone="Europe/Vienna"
      locale="en-GB"
      onRetry={() => {}}
      back={<a href="#seats">Choose other seats</a>}
      onExtend={async () => Date.now() + 15 * MINUTE}
      {...props}
    />
  );
}

/** Every state. The third asks for more at once, by the button that the spec presses. */
export function States() {
  return (
    <div style={column}>
      <Hold left={15 * MINUTE} />
      <Hold left={105 * SECOND} />
      <Hold left={106 * SECOND} what="Your table for 4" onExtend={() => new Promise(() => {})} />
      <Hold
        left={107 * SECOND}
        what="Your fitting at Marlowick"
        onExtend={async () => ({ error: "Somebody is waiting for this time." })}
      />
      <Hold left={108 * SECOND} what="Your 3 places" extended={10} />
      <Hold left={0} />
    </div>
  );
}

export function Bar() {
  return (
    <div style={{ display: "grid", gap: 24 }}>
      <Hold left={15 * MINUTE} variant="bar" />
      <Hold left={105 * SECOND} variant="bar" />
      <Hold left={0} variant="bar" />
    </div>
  );
}

const guests = Array.from({ length: 30 }, (_, i) => `Guest ${i + 1}`);

/** A checkout that is longer than the window. */
export function Sticky() {
  return (
    <div>
      <Hold left={90 * SECOND} variant="bar" sticky />
      <form style={{ display: "grid", gap: 12, padding: 16 }}>
        {guests.map((guest) => (
          <label key={guest} style={{ display: "grid", gap: 4 }}>
            {guest}
            <input style={{ height: 40, border: "1px solid" }} />
          </label>
        ))}
      </form>
    </div>
  );
}
