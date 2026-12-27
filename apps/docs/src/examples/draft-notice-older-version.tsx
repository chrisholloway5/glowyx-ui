"use client";

import { DraftNotice } from "glowyx-ui";

export default function DraftNoticeOlderVersion() {
  return (
    <DraftNotice
      variant="bar"
      draft={{ savedAt: "2026-03-02T08:00:00Z", by: "Ben", outdated: true }}
      now="2026-05-07T10:00:00Z"
      labels={{ outdated: "Prices changed on Wednesday" }}
      onContinue={() => {}}
      onDiscard={() => {}}
    />
  );
}
