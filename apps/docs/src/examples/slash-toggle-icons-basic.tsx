"use client";

import {
  BellToggleIcon,
  Button,
  CameraToggleIcon,
  CaptionsToggleIcon,
  EyeToggleIcon,
  LocationToggleIcon,
  MicToggleIcon,
  ScreenShareToggleIcon,
  SpeakerToggleIcon,
} from "glowyx-ui";
import { useState } from "react";

const icons = [
  { name: "Eye", Icon: EyeToggleIcon },
  { name: "Microphone", Icon: MicToggleIcon },
  { name: "Camera", Icon: CameraToggleIcon },
  { name: "Bell", Icon: BellToggleIcon },
  { name: "Speaker", Icon: SpeakerToggleIcon },
  { name: "Screen", Icon: ScreenShareToggleIcon },
  { name: "Location", Icon: LocationToggleIcon },
  { name: "Captions", Icon: CaptionsToggleIcon },
];

export default function SlashToggleIconsBasic() {
  const [on, setOn] = useState(false);
  return (
    <div className="flex flex-col items-center gap-6">
      <ul className="grid grid-cols-2 gap-x-10 gap-y-5 text-sm sm:grid-cols-4">
        {icons.map(({ name, Icon }) => (
          <li key={name} className="flex flex-col items-center gap-2">
            <Icon size={32} on={on} />
            {name}
          </li>
        ))}
      </ul>
      <Button variant="outline" aria-pressed={on} onClick={() => setOn(!on)}>
        Everything on
      </Button>
    </div>
  );
}
