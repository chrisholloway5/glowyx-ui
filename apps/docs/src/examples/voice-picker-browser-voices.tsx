"use client";

import { Button, Field, FieldLabel, Textarea, useBrowserVoices, VoicePicker } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

export default function VoicePickerBrowserVoices() {
  const { voices, pending, speak } = useBrowserVoices();
  const [voice, setVoice] = useState<string | null>(null);
  const [text, setText] = useState("The library opens at nine, and on Saturdays at ten.");
  const [failed, setFailed] = useState(false);
  const reading = useRef<AbortController | null>(null);
  useEffect(() => () => reading.current?.abort(), []);

  async function read() {
    reading.current?.abort();
    const control = new AbortController();
    reading.current = control;
    setFailed(false);
    try {
      await speak(text, voice ?? "", control);
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field>
        <FieldLabel>Voice</FieldLabel>
        <VoicePicker
          voices={voices}
          loading={pending}
          value={voice}
          onValueChange={setVoice}
          onSample={({ id, name }, options) => speak(name, id, options)}
          labels={{ empty: "This browser has no voices of its own." }}
        />
      </Field>
      <Field>
        <FieldLabel>Text</FieldLabel>
        <Textarea value={text} onChange={(event) => setText(event.target.value)} />
      </Field>
      <Button className="self-start" onClick={read}>
        Read aloud
      </Button>
      <p role="status" className="text-destructive text-sm empty:hidden">
        {failed && "This device can’t read it aloud. Try another voice."}
      </p>
    </div>
  );
}
