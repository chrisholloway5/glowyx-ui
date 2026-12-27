"use client";

import { Button, formatElapsed, useFilePicker, useVideoStills } from "glowyx-ui";
import { Film } from "lucide-react";
import { useState } from "react";

export default function UseVideoStillsFile() {
  const [film, setFilm] = useState<File>();
  const { open } = useFilePicker({ accept: "video/*" });
  const { stills, status, duration } = useVideoStills(film, { count: 10, width: 128 });

  const choose = async () => {
    const [file] = await open();
    if (file) setFilm(file);
  };

  return (
    <div className="flex w-full max-w-lg flex-col items-start gap-3">
      <Button variant="outline" onClick={choose}>
        <Film aria-hidden="true" />
        Choose a film
      </Button>
      <div className="grid h-14 w-full grid-cols-10 overflow-hidden rounded-lg border border-border bg-muted">
        {stills.map(({ time, url }) => (
          // biome-ignore lint/performance/noImgElement: a framework's image component takes the same props.
          <img key={time} src={url} alt="" className="h-full w-full object-cover" />
        ))}
      </div>
      <p role="status" className="text-muted-foreground text-sm">
        {status === "idle" && "No film yet. It stays on your computer."}
        {status === "error" && "This browser can't play that film. Try an MP4."}
        {status === "done" && `${film?.name}, ${formatElapsed((duration ?? 0) * 1000)}`}
      </p>
    </div>
  );
}
