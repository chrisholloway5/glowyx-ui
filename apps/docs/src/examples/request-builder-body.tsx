"use client";

import { type ReadyRequest, RequestBuilder } from "glowyx-ui";
import { useState } from "react";

export default function RequestBuilderBody() {
  const [sent, setSent] = useState<ReadyRequest>();

  return (
    <div className="grid w-full max-w-2xl grid-cols-1 gap-3">
      <RequestBuilder
        tabs={["body", "headers"]}
        bodyKinds={["json", "form"]}
        methods={["POST", "PUT", "PATCH"]}
        copyAs={["curl"]}
        defaultValue={{
          method: "POST",
          url: "https://api.example.com/v1/bookings",
          headers: [{ id: "key", key: "Idempotency-Key", value: "booking-7f3a" }],
          body: {
            kind: "json",
            text: '{\n  "table": 4,\n  "guests": 2,\n  "time": "2026-08-14T19:30"\n}',
          },
        }}
        onSend={(request) => setSent(request)}
      />
      <p role="status" className="text-muted-foreground text-sm">
        {sent && `Sent as ${sent.headers.find(([name]) => name === "Content-Type")?.[1]}.`}
      </p>
    </div>
  );
}
