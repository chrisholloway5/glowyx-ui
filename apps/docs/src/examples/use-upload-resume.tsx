"use client";

import {
  Button,
  formatBytes,
  Label,
  Progress,
  ProgressLabel,
  ProgressValue,
  Switch,
  useUpload,
} from "glowyx-ui";
import { useRef, useState } from "react";

const MB = 1024 * 1024;

export default function UseUploadResume() {
  const [cut, setCut] = useState(false);
  const broken = useRef(false);
  /** The pieces that the stand-in server has. */
  const have = useRef(new Set<number>());
  const { upload, files, pause, resume, cancel } = useUpload({
    begin: async () => ({ id: "upload-1", have: [...have.current] }),
    send: async ({ index, signal }) => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      signal.throwIfAborted();
      if (broken.current) throw new Error("The connection was cut");
      have.current.add(index);
    },
    finish: async () => have.current.clear(),
    pieceSize: MB,
    atOnce: 1,
    tries: 1,
    // After a new load, the same file goes on where it was.
    rememberKey: "example-uploads",
  });
  const one = files[0];
  const stopped = one?.paused || one?.status === "error";

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-4">
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() =>
            upload(new File([new Uint8Array(12 * MB)], "holiday-film.mp4", { lastModified: 0 }))
          }
        >
          Send a sample film
        </Button>
        {/* These stay, so that the focus stays on them. */}
        <Button variant="outline" onClick={() => (stopped ? resume() : pause())}>
          {stopped ? "Go on" : "Pause"}
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            have.current.clear();
            cancel();
          }}
        >
          Cancel
        </Button>
      </div>
      <Label>
        <Switch
          checked={cut}
          onCheckedChange={(next) => {
            broken.current = next;
            setCut(next);
          }}
        />
        Cut the connection
      </Label>
      {one && (
        <Progress value={one.progress} className="w-full">
          <ProgressLabel className="wrap-anywhere">
            <bdi>{one.file.name}</bdi> (<bdi>{formatBytes(one.file.size)}</bdi>)
          </ProgressLabel>
          <ProgressValue />
        </Progress>
      )}
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {one?.paused && "Paused"}
        {one?.status === "error" && "It failed. Go on sends the rest."}
        {one?.status === "success" && "The film has arrived"}
      </p>
    </div>
  );
}
