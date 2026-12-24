import { useVoiceRecorder } from "glowyx-ui";
import { useEffect, useState } from "react";

declare global {
  interface Window {
    tracks: MediaStreamTrack[];
  }
}

export function Recorder() {
  const [note, setNote] = useState<{ sound: Blob; duration: number; type: string }>();
  const [pieces, setPieces] = useState(0);
  const { state, error, stream, start, pause, resume, stop, cancel } = useVoiceRecorder({
    timeslice: 100,
    onData: () => setPieces((count) => count + 1),
    onComplete: (sound, details) => setNote({ sound, ...details }),
  });
  useEffect(() => {
    if (stream) window.tracks = stream.getTracks();
  }, [stream]);
  return (
    <div data-glowyx-use-voice-recorder="">
      {Object.entries({ start, pause, resume, stop, cancel }).map(([name, act]) => (
        <button key={name} type="button" onClick={act}>
          {name}
        </button>
      ))}
      <output>{error ?? state}</output>
      <p data-testid="note">
        {note ? `${note.type} ${Math.round(note.duration)} ${note.sound.size}` : "none"}
      </p>
      <p data-testid="pieces">{pieces}</p>
    </div>
  );
}
