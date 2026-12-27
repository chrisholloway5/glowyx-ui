"use client";

import { LogViewer, parseLogLine } from "glowyx-ui";
import { useState } from "react";

const all = [
  '{"time":"2026-12-24T09:00:00Z","level":"info","msg":"order 1041 received","service":"shop"}',
  '{"time":"2026-12-24T09:12:00Z","level":"info","msg":"order 1042 received","service":"shop"}',
  '{"time":"2026-12-24T09:30:00Z","level":"warn","msg":"stock is low: winter coat","service":"stock"}',
  '{"time":"2026-12-24T09:41:00Z","level":"info","msg":"order 1043 received","service":"shop"}',
].map(parseLogLine);

export default function LogViewerDetails() {
  const [from, setFrom] = useState(2);

  return (
    <LogViewer
      className="w-full"
      label="Shop log"
      lines={all.slice(from)}
      defaultFollow={false}
      wrap
      height="auto"
      locale="en-US"
      timeZone="UTC"
      onLoadOlder={
        from > 0
          ? async () => {
              await new Promise((done) => setTimeout(done, 600));
              setFrom(0);
            }
          : undefined
      }
      renderDetail={(line) => (
        <dl className="m-0 text-xs">
          <dt className="text-muted-foreground">Id</dt>
          <dd className="m-0">{line.id}</dd>
        </dl>
      )}
    />
  );
}
