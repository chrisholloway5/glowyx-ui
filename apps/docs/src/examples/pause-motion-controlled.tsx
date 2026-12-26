"use client";

import { MotionScope, Orbit, OrbitItem, OrbitRing, Switch } from "glowyx-ui";
import { CameraIcon, MailIcon, MusicIcon, SunIcon } from "lucide-react";
import { useState } from "react";

export default function PauseMotionControlled() {
  const [moves, setMoves] = useState(true);
  return (
    <MotionScope paused={!moves} onPausedChange={(paused) => setMoves(!paused)}>
      <div className="flex w-full max-w-md flex-wrap items-center justify-center gap-8">
        <label className="flex items-center gap-3 font-medium text-sm" htmlFor="page-motion">
          <Switch id="page-motion" checked={moves} onCheckedChange={setMoves} />
          Animations
        </label>
        <Orbit className="w-48">
          <SunIcon aria-hidden="true" />
          <OrbitRing aria-hidden="true">
            <OrbitItem>
              <MailIcon />
            </OrbitItem>
            <OrbitItem>
              <MusicIcon />
            </OrbitItem>
            <OrbitItem>
              <CameraIcon />
            </OrbitItem>
          </OrbitRing>
        </Orbit>
      </div>
    </MotionScope>
  );
}
