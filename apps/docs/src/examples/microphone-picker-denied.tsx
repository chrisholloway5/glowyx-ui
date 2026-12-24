"use client";

import { Button, MicrophonePicker, Textarea, type UseAudioDevicesReturn } from "glowyx-ui";
import { useState } from "react";

/** What useAudioDevices() gives after somebody said no. In your app: const devices = useAudioDevices(); */
const devices: UseAudioDevicesReturn = {
  devices: [],
  permission: "denied",
  error: "denied",
  pending: false,
  request: async () => false,
};

export default function MicrophonePickerDenied() {
  const [writes, setWrites] = useState(false);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4 rounded-xl border border-border bg-card p-5 text-card-foreground">
      <h3 className="font-semibold">Tell us what happened</h3>
      <MicrophonePicker
        audioDevices={devices}
        labels={{
          problems: {
            denied:
              "Your browser keeps the microphone from this page. Press the sign to the left of the address, allow the microphone there, then try again.",
            "in-use": "Another app has the microphone. Close it there, then try again.",
            "no-device": "We can’t find a microphone. Connect one, or write to us.",
            insecure: "Open this page with https:// to use your microphone.",
            unsupported: "This browser can’t record. Write to us instead.",
            failed: "We couldn’t get to your microphone. Try again, or write to us.",
          },
        }}
      />
      {devices.error && !writes && (
        <Button variant="secondary" className="self-start" onClick={() => setWrites(true)}>
          Write instead
        </Button>
      )}
      {writes && <Textarea autoFocus aria-label="What happened" rows={4} />}
    </div>
  );
}
