import { useEffect, useState } from "react";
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

/** A hundred prices that change thirty times a second, up and down by chance. */
export function Storm() {
  const [prices, setPrices] = useState(() => Array.from({ length: 100 }, () => 100));
  useEffect(() => {
    const timer = setInterval(
      () => setPrices((all) => all.map((price) => price + (Math.random() < 0.5 ? -0.01 : 0.01))),
      33,
    );
    return () => clearInterval(timer);
  }, []);
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(10, 1fr)" }}>
      {prices.map((price, at) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a hundred places that stay.
        <LiveValue key={at} value={price} format={euros} locale="en-IE" size="sm" />
      ))}
    </div>
  );
}
