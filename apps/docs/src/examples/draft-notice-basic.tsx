"use client";

import { DraftNotice, Field, FieldLabel, Input } from "glowyx-ui";
import { useState } from "react";

export default function DraftNoticeBasic() {
  const [draft, setDraft] = useState<{ savedAt: string; changes: number } | null>({
    savedAt: "2026-05-05T14:20:00Z",
    changes: 3,
  });
  return (
    <form className="flex w-full max-w-md flex-col gap-3">
      <DraftNotice
        draft={draft}
        now="2026-05-07T10:00:00Z"
        onContinue={() => setDraft(null)}
        onCompare={() => {}}
        onDiscard={() => setDraft(null)}
      />
      <Field>
        <FieldLabel>Title</FieldLabel>
        <Input />
      </Field>
    </form>
  );
}
