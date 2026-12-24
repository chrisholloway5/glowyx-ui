"use client";

import { Button, ConfirmDialog, Label, Link, Textarea, useLeaveGuard } from "glowyx-ui";
import { useState } from "react";

const saved = "Our shop is closed on Mondays.";

export default function UseLeaveGuardBasic() {
  const [text, setText] = useState(saved);
  const { blocked, proceed, stay } = useLeaveGuard(text !== saved);

  return (
    <div className="grid w-full max-w-md gap-4">
      <div className="grid gap-2">
        <Label htmlFor="leave-guard-note">Note for visitors</Label>
        <Textarea
          id="leave-guard-note"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button variant="outline" onClick={() => setText(saved)}>
          Undo changes
        </Button>
        <p className="text-sm">
          Change the note, then go to{" "}
          <Link href="https://chrisholloway5.github.io/glowyx-ui/docs/hooks/">all hooks</Link>.
        </p>
      </div>
      <ConfirmDialog
        open={blocked !== null}
        onOpenChange={(open) => !open && stay()}
        variant="destructive"
        title="Leave without saving?"
        description="Your changes to the note will be lost."
        action="Leave"
        cancel="Keep editing"
        onConfirm={proceed}
      />
    </div>
  );
}
