"use client";

import { DraftNotice, type DraftNoticeListDraft } from "glowyx-ui";
import { useState } from "react";

export default function DraftNoticeSeveral() {
  const [drafts, setDrafts] = useState<DraftNoticeListDraft[]>([
    { id: "spring", title: "Spring prices", savedAt: "2026-05-05T14:20:00Z" },
    { id: "autumn", title: "Autumn prices", savedAt: "2026-05-06T09:00:00Z" },
  ]);
  const without = (id?: string) => setDrafts((all) => all.filter((one) => one.id !== id));
  return (
    <DraftNotice
      draft={null}
      drafts={drafts}
      now="2026-05-07T10:00:00Z"
      onContinue={without}
      onDiscard={without}
    />
  );
}
