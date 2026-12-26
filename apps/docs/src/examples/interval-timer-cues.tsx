"use client";

import { IntervalTimer, Label, Switch } from "glowyx-ui";
import { useState } from "react";

const names = { sound: "Tones", speak: "Voice", vibrate: "Vibration" };

export default function IntervalTimerCues() {
  const [cues, setCues] = useState({ sound: true, speak: false, vibrate: true });
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <IntervalTimer
        aria-label="Stretching"
        rounds={5}
        cues={cues}
        phases={[
          { id: "left", label: "Left side", seconds: 30, tone: "success" },
          { id: "right", label: "Right side", seconds: 30, tone: "info" },
        ]}
      />
      <div className="flex flex-wrap justify-center gap-x-6 gap-y-3">
        {(["sound", "speak", "vibrate"] as const).map((cue) => (
          <Label key={cue}>
            <Switch
              checked={cues[cue]}
              onCheckedChange={(checked) => setCues({ ...cues, [cue]: checked })}
            />
            {names[cue]}
          </Label>
        ))}
      </div>
    </div>
  );
}
