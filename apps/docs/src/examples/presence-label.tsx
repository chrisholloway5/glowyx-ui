"use client";

import {
  Avatar,
  AvatarFallback,
  Presence,
  type PresenceStatus,
  Toggle,
  ToggleGroup,
} from "glowyx-ui";
import { useState } from "react";

const choices = [
  { value: "online", label: "Online" },
  { value: "away", label: "Away" },
  { value: "busy", label: "Busy" },
] as const;

export default function PresenceLabel() {
  const [status, setStatus] = useState<PresenceStatus>("away");
  return (
    <div className="flex w-full max-w-sm flex-col gap-5">
      <div className="flex items-center gap-3 border-border border-b pb-4">
        <Avatar aria-hidden="true">
          <AvatarFallback>AR</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col items-start">
          <h4 className="font-medium text-sm">Ana Reyes</h4>
          {/* Her own choice shows at once. For what others see, keep the second it waits. */}
          <Presence status={status} pulse delay={0} />
        </div>
      </div>
      <ToggleGroup
        aria-label="Ana's status"
        value={[status]}
        onValueChange={([next]) => next && setStatus(next as PresenceStatus)}
      >
        {choices.map(({ value, label }) => (
          <Toggle key={value} value={value}>
            {label}
          </Toggle>
        ))}
      </ToggleGroup>
    </div>
  );
}
