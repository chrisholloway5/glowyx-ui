import { type ActivityEntry, ActivityFeed, Card, CardContent } from "glowyx-ui";
import { useState } from "react";

const here = { locale: "en-GB", timeZone: "UTC" } as const;
const now = "2026-12-24T12:00:00Z";
const ana = { name: "Ana Silva", href: "#ana" };
const ben = { name: "Ben Okafor" };

const changed = (label: string, time: number | string, more?: Partial<ActivityEntry>) => ({
  id: label,
  actor: ana,
  action: "changed",
  target: { label, href: `#${label}`, plural: "files" },
  time,
  ...more,
});
const minutes = (count: number) => Date.parse(now) - count * 60_000;

/** One after another, the newest first, each of another person than the one before. */
const history = (count: number, from: number, step: number) =>
  Array.from({ length: count }, (_, at) =>
    changed(`Entry ${from + at}`, minutes((from + at) * step), {
      actor: (from + at) % 2 ? ana : ben,
    }),
  );

const files = ["header.tsx", "footer.tsx", "index.ts", "readme.md"].map((label, at) =>
  changed(label, minutes(10 + at)),
);

export function Runs() {
  return (
    <div style={{ padding: 20 }}>
      <ActivityFeed {...here} now={now} items={[...files, ...history(1, 60, 1)]} />
      <button type="button">After</button>
    </div>
  );
}

const terms =
  "Payment within 30 days of the date on this invoice. If you pay within 10 days, take two percent off the total. After 30 days we may charge interest at four percent a year.";

/** Without a time from the server, as on most pages. */
export function Arrival() {
  return (
    <div style={{ padding: 20, fontFamily: "Arial" }}>
      <ActivityFeed
        {...here}
        items={[
          ...files,
          changed("Invoice 1042", minutes(90), {
            changes: [
              { field: "Status", from: "Draft", to: "Paid" },
              { field: "Terms", from: terms, to: `${terms} ${terms}` },
            ],
          }),
          changed("Budget", minutes(24 * 60), { detail: <p>The numbers are in.</p> }),
          changed("Forecast", minutes(24 * 60 * 9)),
        ]}
        hasMore
        onLoadMore={async () => {}}
      />
      <p>What stands below</p>
    </div>
  );
}

function Growing({ inBox }: { inBox: boolean }) {
  const [count, setCount] = useState(0);
  const added = Array.from({ length: count }, (_, at) =>
    changed(`New ${count - at}`, minutes(0), { actor: ben, action: `did ${count - at} to` }),
  );
  return (
    <>
      <button
        type="button"
        style={{ position: "fixed", top: 0, right: 0, zIndex: 20 }}
        onClick={() => setCount((count) => count + 3)}
      >
        Add three
      </button>
      <div
        data-box=""
        style={inBox ? { width: 400, height: 300, overflow: "auto" } : { width: 400 }}
      >
        <ActivityFeed {...here} now={now} items={[...added, ...history(60, 1, 30)]} />
      </div>
    </>
  );
}
export const InBox = () => <Growing inBox />;
export const InPage = () => <Growing inBox={false} />;

/** Three pages: the second goes on with the same day and the last run, the third begins another day. */
const pages = [
  [changed("A", minutes(10)), changed("B", minutes(60)), changed("C", minutes(61))],
  [changed("D", minutes(62)), changed("E", minutes(240))],
  [changed("F", minutes(60 * 24)), changed("G", minutes(60 * 30))],
];
export function Pages() {
  const [count, setCount] = useState(1);
  return (
    <div style={{ padding: 20 }}>
      <ActivityFeed
        {...here}
        now={now}
        items={pages.slice(0, count).flat()}
        hasMore={count < pages.length}
        onLoadMore={async () => setCount((count) => count + 1)}
      />
    </div>
  );
}

/** Parents that ask their content how wide it is. */
export function Shrunk() {
  return (
    <>
      {(["flex", "inline-block", "grid"] as const).map((display) => (
        <div key={display} style={{ display, justifyItems: "start", fontFamily: "Arial" }}>
          <div data-around={display}>
            <ActivityFeed {...here} now={now} items={files.slice(0, 1)} />
          </div>
        </div>
      ))}
    </>
  );
}

export function OnCard() {
  return (
    <div data-box="" style={{ width: 400, height: 300, overflow: "auto" }}>
      <Card>
        <CardContent>
          <ActivityFeed {...here} now={now} items={history(60, 1, 30)} />
        </CardContent>
      </Card>
    </div>
  );
}

export function Rooms() {
  return (
    <>
      {[220, 280, 320].map((width) => (
        <div key={width} data-room={width} style={{ width, fontFamily: "Arial" }}>
          <ActivityFeed
            {...here}
            now={now}
            variant="cards"
            items={[
              ...files,
              changed("a-very-long-file-name-that-has-no-place-to-break.test.tsx", minutes(400), {
                actor: { name: "Wilhelmina Rautenbach-Oosterhuizen von und zu Wolkenstein" },
                changes: [{ field: "Status", from: "Waiting for approval", to: "Paid" }],
              }),
            ]}
          />
        </div>
      ))}
    </>
  );
}
