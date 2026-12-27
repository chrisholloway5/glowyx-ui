import { Button, MuteStrip, type MuteValue, MuteWindowDialog } from "glowyx-ui";
import { useState } from "react";

export function Flow() {
  const [muted, setMuted] = useState<MuteValue | null>(null);
  return (
    <>
      <MuteWindowDialog scope="Pump house" onMute={setMuted}>
        <Button>Mute pumps</Button>
      </MuteWindowDialog>
      {muted && (
        <MuteStrip
          from={muted.from ?? 0}
          to={muted.to}
          reason={muted.reason}
          onEnd={() => setMuted(null)}
        />
      )}
    </>
  );
}
