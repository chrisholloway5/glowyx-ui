import { TimeSlots } from "glowyx-ui";
import { useState } from "react";

const book = { date: "2026-12-24", timeZone: "Europe/London", locale: "en-GB" } as const;
const times = (count: number) =>
  Array.from({ length: count }, (_, i) =>
    new Date(Date.UTC(2026, 11, 24, 9, i * 30)).toISOString(),
  );

export function LoadsRow() {
  return <Loads layout="row" />;
}

export function Loads({ layout }: { layout?: "row" }) {
  const [loading, setLoading] = useState(false);
  return (
    <div style={{ width: 288 }}>
      <TimeSlots
        {...book}
        layout={layout}
        slots={times(14).map((start, i) => ({ start, seats: i + 1 }))}
        loading={loading}
      />
      <button type="button" onClick={() => setLoading(!loading)}>
        Load
      </button>
    </div>
  );
}

export function Twelve() {
  return (
    <div id="room" style={{ width: 272 }}>
      <TimeSlots {...book} slots={times(8)} locale="en-US" />
    </div>
  );
}

export function Row() {
  return (
    <div id="room" style={{ width: 272 }}>
      <TimeSlots {...book} slots={times(14)} layout="row" defaultValue={times(14)[12]} />
    </div>
  );
}

export function Confirm() {
  const [booked, setBooked] = useState("");
  return (
    <div style={{ width: 272 }}>
      {(["list", "grid", "row"] as const).map((layout) => (
        <section key={layout} id={layout}>
          <TimeSlots
            {...book}
            slots={times(3)}
            layout={layout}
            onConfirm={(value) => setBooked(value)}
          />
        </section>
      ))}
      <output>{booked}</output>
    </div>
  );
}
