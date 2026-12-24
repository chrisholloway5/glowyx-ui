import { LocalTime } from "glowyx-ui";

const moment = "2026-12-24T14:00:00Z";

export default function LocalTimeServer() {
  return (
    <dl className="grid w-full max-w-md gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
      <dt className="text-muted-foreground">In the server&apos;s HTML</dt>
      <dd className="mb-2 sm:mb-0">
        <LocalTime value={moment} timeZone="UTC" showZone="always" />
      </dd>
      <dt className="text-muted-foreground">Once the page is hydrated</dt>
      <dd>
        <LocalTime value={moment} />
      </dd>
    </dl>
  );
}
