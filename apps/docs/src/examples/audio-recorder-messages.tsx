"use client";

import { AudioPlayer, AudioRecorder } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

interface Note {
  url: string;
  seconds: number;
}

export default function AudioRecorderMessages() {
  const [notes, setNotes] = useState<Note[]>([]);
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach(URL.revokeObjectURL), []);

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      {notes.map(({ url, seconds }, i) => (
        <AudioPlayer
          key={url}
          layout="bubble"
          seek="bar"
          label={`Note ${i + 1}`}
          src={url}
          duration={seconds}
          className="w-64 max-w-full self-end"
        />
      ))}
      {/* The value stays null, so each note goes straight to the list and the next one can begin. */}
      <AudioRecorder
        value={null}
        maxDuration={60}
        aria-label="New note"
        onValueChange={(note, { duration }) => {
          if (!note) return;
          const url = URL.createObjectURL(note);
          urls.current.push(url);
          setNotes((last) => [...last, { url, seconds: duration ?? 0 }]);
        }}
      />
    </div>
  );
}
