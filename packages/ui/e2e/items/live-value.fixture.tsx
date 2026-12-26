import { useState } from "react";
import { LiveValue } from "../../src/components/ui/live-value.js";

const euros = { style: "currency", currency: "EUR" } as const;

/** One button for each value, and a word on either side that must not move. */
export function Row({ mark = "arrow" }: { mark?: "arrow" | "flash" }) {
  const [value, setValue] = useState<number | null>(1000);
  return (
    <div style={{ padding: 24 }}>
      <p>
        <span id="before">Gold</span>{" "}
        <LiveValue
          value={value}
          mark={mark}
          format={euros}
          locale="en-IE"
          staleAfter={60}
          updatedAt="2026-12-24T13:00:00Z"
          now="2026-12-24T13:00:10Z"
        />{" "}
        <span id="after">an ounce</span>
      </p>
      {[999, 1001, null].map((next) => (
        <button key={String(next)} type="button" onClick={() => setValue(next)}>
          to {String(next)}
        </button>
      ))}
    </div>
  );
}

export const Flash = () => <Row mark="flash" />;

/** As wide as its box, where a tint that took room would make it scroll. */
export function Tight() {
  const [value, setValue] = useState(1);
  return (
    <div>
      <div id="box" style={{ width: "fit-content", overflow: "auto" }}>
        <LiveValue value={value} hold={5000} />
      </div>
      <button type="button" onClick={() => setValue(2)}>
        more
      </button>
    </div>
  );
}
