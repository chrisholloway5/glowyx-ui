"use client";

import { Button, Field, FieldLabel, MicrophonePicker } from "glowyx-ui";
import { Volume2Icon } from "lucide-react";
import { useState } from "react";

/** Two notes, one after the other, from the speaker with this id. */
async function chime(speaker: string) {
  const audio = new AudioContext();
  // Not every browser can choose the speaker. Then the system's own plays.
  if ("setSinkId" in audio) await (audio.setSinkId as (id: string) => Promise<void>)(speaker);
  for (const [i, note] of [523, 784].entries()) {
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const start = audio.currentTime + i * 0.2;
    tone.frequency.value = note;
    volume.gain.setValueAtTime(0.2, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.5);
    tone.connect(volume).connect(audio.destination);
    tone.start(start);
    tone.stop(start + 0.5);
  }
  setTimeout(() => audio.close(), 1000);
}

export default function MicrophonePickerBeforeACall() {
  const [microphone, setMicrophone] = useState("");
  const [speaker, setSpeaker] = useState("");
  const [failed, setFailed] = useState(false);
  const [joined, setJoined] = useState(false);

  return (
    <section
      aria-labelledby="before-a-call"
      className="flex w-full max-w-sm flex-col gap-5 rounded-xl border border-border bg-card p-5 text-card-foreground"
    >
      <div>
        <h3 id="before-a-call" className="font-semibold">
          Garden committee
        </h3>
        <p className="text-muted-foreground text-sm">Starts at 18:30. Two people are waiting.</p>
      </div>
      <Field>
        <FieldLabel>Microphone</FieldLabel>
        {/* The one to use now, also when the chosen one is pulled out during the call. */}
        <MicrophonePicker onActiveDeviceChange={setMicrophone} />
      </Field>
      <Field>
        <FieldLabel>Speaker</FieldLabel>
        <MicrophonePicker kind="output" onActiveDeviceChange={setSpeaker} />
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => {
            setFailed(false);
            chime(speaker).catch(() => setFailed(true));
          }}
        >
          <Volume2Icon aria-hidden="true" />
          Play a sound
        </Button>
        <p role="status" className="text-muted-foreground text-xs empty:hidden">
          {failed && "This speaker plays nothing. Choose another one."}
        </p>
      </Field>
      <Button onClick={() => setJoined(!joined)}>
        {joined ? "Leave the call" : "Join the call"}
      </Button>
      <p role="status" className="-mt-2 text-center text-muted-foreground text-xs empty:hidden">
        {joined &&
          `They hear you through ${microphone ? "the microphone you chose" : "your system’s microphone"}.`}
      </p>
    </section>
  );
}
