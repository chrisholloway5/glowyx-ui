"use client";

import { Button, MuteWindowDialog } from "glowyx-ui";

export default function MuteWindowWouldHaveRung() {
  return (
    <MuteWindowDialog
      scope="Door alarms of building B"
      onMute={() => {}}
      preview={async () => ({
        total: 14,
        critical: 0,
        examples: ["Door B left open", "Door B forced"],
      })}
      locale="en-US"
    >
      <Button variant="outline">Mute the doors</Button>
    </MuteWindowDialog>
  );
}
