"use client";

import {
  MenuItem,
  MenuSeparator,
  SplitButton,
  SplitButtonAction,
  SplitButtonMenu,
} from "glowyx-ui";
import { useState } from "react";

export default function SplitButtonBasic() {
  const [done, setDone] = useState("");
  return (
    <div className="flex flex-col items-center gap-3">
      <SplitButton aria-label="Send the newsletter">
        <SplitButtonAction onClick={() => setDone("Sent to 214 readers.")}>
          Send now
        </SplitButtonAction>
        <SplitButtonMenu label="More ways to send">
          <MenuItem onClick={() => setDone("It goes out tomorrow at 9:00.")}>
            Send tomorrow at 9:00
          </MenuItem>
          <MenuItem onClick={() => setDone("A copy is on its way to you.")}>
            Send only to me
          </MenuItem>
          <MenuSeparator />
          <MenuItem onClick={() => setDone("Saved as a draft.")}>Save as a draft</MenuItem>
        </SplitButtonMenu>
      </SplitButton>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {done}
      </p>
    </div>
  );
}
