import { DayHeading } from "glowyx-ui";
import { useState } from "react";

const numbers = (count: number) => Array.from({ length: count }, (_, i) => i + 1);
const days = ["2026-12-24", "2026-12-23", "2026-12-20"];

export function Feed() {
  return (
    <div id="list" style={{ height: 300, overflowY: "auto", position: "relative" }}>
      {days.map((day) => (
        <section key={day}>
          <DayHeading date={day} sticky locale="en-GB" now="2026-12-24T12:00:00Z" timeZone="UTC" />
          {numbers(8).map((i) => (
            <p key={i} style={{ margin: 0 }}>
              <button type="button" style={{ height: 40 }}>
                {day} no. {i}
              </button>
            </p>
          ))}
        </section>
      ))}
    </div>
  );
}

export function Chat() {
  const [pressed, setPressed] = useState("");
  return (
    <div id="list" style={{ height: 300, overflowY: "auto", position: "relative" }}>
      <DayHeading date="2026-12-20" variant="pill" sticky locale="en-GB" />
      {numbers(20).map((i) => (
        <button
          key={i}
          type="button"
          style={{ display: "block", width: "100%", height: 40 }}
          onClick={() => setPressed(String(i))}
        >
          Message {i}
        </button>
      ))}
      <output>{pressed}</output>
    </div>
  );
}

export function Narrow() {
  return (
    <div id="list" style={{ width: 280 }}>
      {(["plain", "line", "pill"] as const).map((variant) => (
        <DayHeading key={variant} variant={variant} date="2024-02-29" dateStyle="full" locale="de">
          3 Nachrichten von sehr vielen Leuten
        </DayHeading>
      ))}
    </div>
  );
}
