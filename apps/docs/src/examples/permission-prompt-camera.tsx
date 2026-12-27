"use client";

import { Button, PermissionPrompt } from "glowyx-ui";
import { CameraOffIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

function Preview({ stream, onStop }: { stream: MediaStream; onStop: () => void }) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream]);

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-3">
      <video
        ref={video}
        tabIndex={-1}
        autoPlay
        muted
        playsInline
        aria-label="How others see you"
        className="aspect-video w-full -scale-x-100 rounded-lg bg-muted object-cover"
      />
      <Button size="sm" variant="outline" onClick={onStop}>
        <CameraOffIcon />
        Switch off
      </Button>
    </div>
  );
}

export default function PermissionPromptCamera() {
  const [asking, setAsking] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);

  // The camera's light goes out with the preview, and when somebody leaves the page.
  useEffect(
    () => () => {
      for (const track of stream?.getTracks() ?? []) track.stop();
    },
    [stream],
  );

  if (stream) return <Preview stream={stream} onStop={() => setStream(null)} />;
  return (
    <PermissionPrompt permission="camera" title="Your camera">
      {/* A function draws each state itself. Once it is allowed, a press starts the camera at once. */}
      {({ state, request }) => (
        <>
          <Button
            loading={state === "asking"}
            onClick={async () => {
              if (state !== "granted") return setAsking(true);
              const { result } = await request();
              if (result) setStream(result);
            }}
          >
            Join with video
          </Button>
          <PermissionPrompt
            variant="dialog"
            permission="camera"
            title="Let the others see you"
            description="Your camera is on only during the call. Nothing is recorded."
            open={asking}
            onOpenChange={setAsking}
            onGranted={setStream}
          />
        </>
      )}
    </PermissionPrompt>
  );
}
