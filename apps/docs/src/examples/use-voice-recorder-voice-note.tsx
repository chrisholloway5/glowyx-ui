"use client";

import { Button, formatDuration, useObjectUrl, useVoiceRecorder } from "glowyx-ui";
import { Mic, Square } from "lucide-react";
import { useState } from "react";

const problems = {
  denied: "The microphone is blocked. Allow it in your browser's settings for this page.",
  "no-device": "We can't find a microphone. Plug one in, then try again.",
  "in-use": "Another program is using the microphone. Close it, then try again.",
  unsupported: "This browser can't record sound here. Try another one.",
  failed: "The recording stopped. Please try again.",
};

export default function UseVoiceRecorderVoiceNote() {
  const [note, setNote] = useState<{ sound: Blob; duration: number }>();
  const { state, error, start, stop } = useVoiceRecorder({
    onComplete: (sound, { duration }) => setNote({ sound, duration }),
  });
  const address = useObjectUrl(note?.sound);
  const isRecording = state === "recording";

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-4">
      {/* One button for both, so that the focus stays where it is. */}
      <Button
        variant={isRecording ? "destructive" : "outline"}
        onClick={isRecording ? stop : start}
      >
        {isRecording ? <Square aria-hidden="true" /> : <Mic aria-hidden="true" />}
        {isRecording ? "Stop" : note ? "Record again" : "Record a voice note"}
      </Button>
      <p role="status" className="text-muted-foreground text-sm">
        {error
          ? problems[error]
          : state === "asking"
            ? "Allow the microphone to begin."
            : isRecording
              ? "Recording. Say what you want to say."
              : note
                ? `Your note is ${formatDuration(Math.max(1, Math.round(note.duration / 1000)), { locale: "en" })} long.`
                : "Nothing leaves this page until you send it."}
      </p>
      {address && !isRecording && (
        // biome-ignore lint/a11y/useMediaCaption: what somebody just said has no captions yet
        <audio controls src={address} aria-label="Your voice note" className="w-full" />
      )}
    </div>
  );
}
