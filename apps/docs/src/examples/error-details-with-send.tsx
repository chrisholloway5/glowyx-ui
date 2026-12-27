"use client";

import { ErrorDetails } from "glowyx-ui";
import { useState } from "react";

const error = new Error("The invoice couldn't be saved", {
  cause: new Error("The server didn't answer in time"),
});

export default function ErrorDetailsWithSend() {
  const [sent, setSent] = useState("");

  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <ErrorDetails
        code="7C10-44"
        error={error}
        locale="en-US"
        timeZone="UTC"
        onSend={async (report) => {
          // Your own request goes here.
          await new Promise((done) => setTimeout(done, 800));
          setSent(report);
        }}
      />
      {sent && (
        <p className="m-0 text-muted-foreground text-sm">
          The app got {sent.split("\n").length} lines.
        </p>
      )}
    </div>
  );
}
