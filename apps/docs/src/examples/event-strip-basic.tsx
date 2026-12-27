import { EventStrip } from "glowyx-ui";

const start = Date.UTC(2026, 4, 4, 9);
/** Times in minutes after nine. */
const at = (...minutes: number[]) => minutes.map((minute) => start + minute * 60_000);

export default function EventStripBasic() {
  return (
    <EventStrip
      label="Sign-ins this morning"
      showLabel
      rows={[
        { id: "amira", label: "Amira", events: at(4, 5, 7, 48, 49, 122, 171) },
        { id: "jonas", label: "Jonas", events: at(31, 33, 34, 35, 36, 90, 150, 151) },
        { id: "mei", label: "Mei", events: at(2, 64, 65, 180) },
      ]}
      locale="en-US"
      className="max-w-2xl"
    />
  );
}
