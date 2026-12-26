"use client";

import { Button, EditNotice, type EditNoticeProps, Input, Label } from "glowyx-ui";
import { useState } from "react";

const ana = { id: "ana", name: "Ana Silva" };

export default function EditNoticeChanged() {
  const [title, setTitle] = useState("Garden plan");
  const [notice, setNotice] = useState<Pick<EditNoticeProps, "status" | "since">>({ status: null });

  const answer = () => setNotice({ status: null });
  return (
    <div className="flex min-h-56 w-full max-w-xl flex-col gap-4">
      <EditNotice
        {...notice}
        people={[ana]}
        locale="en"
        onReload={() => {
          setTitle("Garden plan for spring");
          answer();
        }}
        onKeep={answer}
      />
      <Label className="flex-col items-stretch">
        Title
        {/* What is typed here stays until its reader decides. */}
        <Input value={title} onChange={(event) => setTitle(event.target.value)} />
      </Label>
      <Button
        className="self-start"
        variant="secondary"
        disabled={notice.status !== null}
        focusableWhenDisabled
        onClick={() => setNotice({ status: "changed", since: Date.now() })}
      >
        Let Ana save
      </Button>
    </div>
  );
}
