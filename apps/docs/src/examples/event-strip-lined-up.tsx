import { EventStrip } from "glowyx-ui";

const day = (hour: number, minute: number) => Date.UTC(2026, 4, 4, hour, minute);
const visits = [
  { id: "a", label: "Visit 1", login: day(8, 2), after: [0, 1, 2, 6, 14] },
  { id: "b", label: "Visit 2", login: day(11, 30), after: [-3, 0, 2, 3, 4, 19] },
  { id: "c", label: "Visit 3", login: null, after: [1, 5] },
];

export default function EventStripLinedUp() {
  return (
    <EventStrip
      label="Pages opened around signing in"
      showLabel
      rows={visits.map(({ id, label, login, after }) => ({
        id,
        label,
        events: after.map((minute) => (login ?? day(15, 0)) + minute * 60_000),
      }))}
      alignOn={Object.fromEntries(visits.flatMap((v) => (v.login ? [[v.id, v.login]] : [])))}
      labels={{ shared: "Signed in" }}
      locale="en-US"
      className="max-w-2xl"
    />
  );
}
