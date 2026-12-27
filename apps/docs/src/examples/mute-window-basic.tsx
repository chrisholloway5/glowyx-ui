"use client";

import { Button, MuteStrip, type MuteValue, MuteWindowDialog } from "glowyx-ui";
import { useState } from "react";

export default function MuteWindowBasic() {
  const [window, setWindow] = useState<MuteValue | null>(null);
  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <MuteWindowDialog scope="Alarms of the pump house" onMute={setWindow}>
        <Button variant="outline">Mute the pump house</Button>
      </MuteWindowDialog>
      {window && (
        <MuteStrip
          className="w-full"
          from={window.from ?? 0}
          to={window.to}
          reason={window.reason}
          onEnd={() => setWindow(null)}
        />
      )}
    </div>
  );
}
