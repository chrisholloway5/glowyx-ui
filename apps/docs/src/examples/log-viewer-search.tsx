import { LogToolbar, LogViewer } from "glowyx-ui";

const lines = Array.from({ length: 1200 }, (_, n) => ({
  id: String(n),
  time: Date.parse("2026-12-24T08:00:00Z") + n * 1700,
  level: n % 97 === 5 ? ("error" as const) : ("info" as const),
  source: "mail",
  text: n % 97 === 5 ? `message ${n} bounced` : `message ${n} delivered`,
}));

export default function LogViewerSearch() {
  return (
    <LogViewer
      className="w-full"
      label="Mail log"
      lines={lines}
      defaultFollow={false}
      height={288}
      locale="en-US"
      timeZone="UTC"
    >
      <LogToolbar fileName="mail-log.txt" />
    </LogViewer>
  );
}
