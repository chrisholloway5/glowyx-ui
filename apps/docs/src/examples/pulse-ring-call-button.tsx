"use client";

import { Button, IconButton, PulseRing } from "glowyx-ui";
import { Phone, PhoneOff } from "lucide-react";
import { useState } from "react";

export default function PulseRingCallButton() {
  const [call, setCall] = useState<"ringing" | "answered" | "declined">("ringing");
  const [paused, setPaused] = useState(false);
  const ringing = call === "ringing";

  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-6 rounded-xl border border-border bg-card p-6 text-card-foreground">
      <div className="text-center" role="status">
        <p className="font-semibold text-lg">Marta Lindqvist</p>
        <p className="text-muted-foreground text-sm">
          {ringing ? "Incoming call" : call === "answered" ? "Connected" : "Call declined"}
        </p>
      </div>
      {ringing ? (
        <div className="flex gap-12">
          <IconButton
            label="Decline"
            variant="destructive"
            size="lg"
            onClick={() => setCall("declined")}
          >
            <PhoneOff />
          </IconButton>
          <PulseRing color="var(--success)" distance={16} paused={paused}>
            <IconButton
              label="Answer"
              size="lg"
              className="bg-success text-success-foreground hover:bg-success/90 forced-colors:border"
              onClick={() => setCall("answered")}
            >
              <Phone />
            </IconButton>
          </PulseRing>
        </div>
      ) : (
        <Button variant="outline" size="lg" onClick={() => setCall("ringing")}>
          Ring again
        </Button>
      )}
      <Button
        variant="ghost"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Resume motion" : "Pause motion"}
      </Button>
    </div>
  );
}
