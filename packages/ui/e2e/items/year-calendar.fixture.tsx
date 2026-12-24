import { YearCalendar, type YearCalendarSpan } from "glowyx-ui";
import { useState } from "react";

const spans: YearCalendarSpan[] = [
  { start: "2026-01-30", end: "2026-02-02", tone: "success", label: "Leave" },
];

/** In a box whose width the test sets. */
export function InABox() {
  return (
    <main id="box" style={{ width: 900 }}>
      <YearCalendar
        aria-label="Year"
        locale="en-GB"
        defaultYear={2026}
        selection="range"
        spans={spans}
        legend
      />
    </main>
  );
}

const page = (props: { scrollToToday?: boolean }) => (
  <main style={{ padding: 16 }}>
    <h1>Days off</h1>
    <YearCalendar aria-label="Year" locale="en-GB" {...props} />
    <div style={{ height: 2000 }} />
  </main>
);

export function OnAPage() {
  return page({});
}

export function AtToday() {
  return page({ scrollToToday: true });
}

/** Everything new at each key: the marks, the spans and the functions. */
export function BesideAField() {
  const [text, setText] = useState("");
  return (
    <main>
      <input aria-label="Note" value={text} onChange={(event) => setText(event.target.value)} />
      <YearCalendar
        aria-label="Year"
        locale="en-GB"
        defaultYear={2026}
        selection="single"
        marks={() => ({ tone: "brand", label: "Open" })}
        spans={spans.map((span) => ({ ...span }))}
        legend
      />
    </main>
  );
}
