import { type Alarm, AlarmStrip } from "glowyx-ui";
import { useState } from "react";

export function Page() {
  const [seen, setSeen] = useState(false);
  const alarms: Alarm[] = ["critical", "high", "low"].map((severity, i) => ({
    id: severity,
    title: i ? `Alarm ${i}` : "Pneumonoultramicroscopicsilicovolcanoconiosis in the loading bay",
    severity: severity as Alarm["severity"],
    since: 0,
    seenBy: seen ? "Ana" : undefined,
  }));
  return (
    <>
      <AlarmStrip alarms={alarms} onSeen={() => setSeen(true)} onOpen={() => {}} now={60_000} />
      <div style={{ height: 2000 }} />
    </>
  );
}

/** Each is marked at once. */
export function Several() {
  const [seen, setSeen] = useState<string[]>([]);
  const alarms = ["0", "1", "2", "3"].map((id) => ({
    id,
    title: `Alarm ${id}`,
    severity: "high" as const,
    since: Number(id),
    seenBy: seen.includes(id) ? "Ana" : undefined,
  }));
  return <AlarmStrip alarms={alarms} onSeen={(ids) => setSeen([...seen, ...ids])} now={60_000} />;
}
