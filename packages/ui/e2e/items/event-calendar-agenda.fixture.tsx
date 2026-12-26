// Agendas in a page, in a box, in a row and beside a view, for event-calendar-agenda.spec.ts.
import {
  addDays,
  type CalendarEvent,
  EventCalendar,
  EventCalendarAgenda,
  EventCalendarContent,
} from "glowyx-ui";
import { type ReactNode, useMemo, useState } from "react";

const settings = { locale: "en-GB", timeZone: "UTC", now: "2036-01-10T07:00:00Z" } as const;
const pause = () => new Promise((done) => setTimeout(done, 80));
/** A day of the test: 0 is the 10th of January 2036, which is today. */
const dayAt = (n: number) => addDays("2036-01-10", n);

/** Three talks on each of the days, with ids such as "2036-01-10-12". */
const talks = (first: number, last: number): CalendarEvent[] =>
  Array.from({ length: last - first + 1 }, (_, i) => dayAt(first + i)).flatMap((date) =>
    [10, 12, 15].map((hour) => ({
      id: `${date}-${hour}`,
      title: `Talk at ${hour}`,
      start: `${date}T${hour}:00`,
      end: `${date}T${hour + 1}:00`,
    })),
  );

/** Ten days, with five more at either end when they are asked for. */
function Growing({ autoLoad }: { autoLoad: number | false }) {
  const [[first, last], setDays] = useState<[number, number]>([0, 9]);
  const [pressed, setPressed] = useState("nothing");
  const events = useMemo(() => talks(first, last), [first, last]);
  return (
    <>
      <EventCalendarAgenda
        {...settings}
        events={events}
        from={dayAt(first)}
        span={last - first + 1}
        autoLoad={autoLoad}
        onShowEarlier={async () => {
          await pause();
          setDays(([first, last]) => [first - 5, last]);
        }}
        onReachEnd={async () => {
          await pause();
          setDays(([first, last]) => [first, last + 5]);
        }}
        onEventPress={({ id }) => setPressed(id)}
        renderDetails={() => "Blue room"}
        renderEnd={({ id }) => (
          <button type="button" onClick={() => setPressed(`Join ${id}`)}>
            Join
          </button>
        )}
      />
      <output style={{ position: "fixed", insetInlineEnd: 0, bottom: 0 }}>{pressed}</output>
    </>
  );
}

/** The page scrolls, and something stands below the list. */
export const InPage = () => (
  <>
    <Growing autoLoad={2} />
    <footer style={{ height: 900 }}>The end of the page</footer>
  </>
);

/** A box of its own that scrolls, in a page that doesn't. */
export const InBox = () => (
  <div data-testid="box" style={{ width: 320, height: 300, overflowY: "auto" }}>
    <Growing autoLoad={false} />
  </div>
);

const Row = ({ children }: { children: ReactNode }) => (
  <div style={{ display: "flex", gap: 20 }}>
    <aside>Side</aside>
    {children}
  </div>
);

/** Nothing in the row says how wide it is. */
export const InRow = () => (
  <Row>
    <EventCalendarAgenda {...settings} events={talks(0, 1)} />
  </Row>
);

/** Nor does anything here. */
export const Shrunk = () => (
  <div style={{ display: "inline-block" }}>
    <EventCalendarAgenda {...settings} events={talks(0, 1)} />
  </div>
);

/** On the screen there is a view, on paper the agenda in place of it. */
export const OnPaper = () => (
  <>
    <style>{`.paper { display: none } @media print { .paper { display: block } .view { display: none } }`}</style>
    <EventCalendar {...settings} events={talks(-7, 14)} views={["week"]}>
      <EventCalendarContent>
        <div className="view">The hours of the week</div>
        <EventCalendarAgenda className="paper" onReachEnd={pause} />
      </EventCalendarContent>
    </EventCalendar>
  </>
);
