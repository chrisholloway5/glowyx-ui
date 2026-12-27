// A real video, drawn here: what the browser says of its playing, and its own controls.
import { usePlayInView } from "glowyx-ui";
import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const video = useRef<HTMLVideoElement>(null);
  const { playing, resting, play, pause } = usePlayInView(video);
  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 160;
    canvas.height = 90;
    const pen = canvas.getContext("2d");
    const timer = setInterval(() => {
      if (!pen) return;
      pen.fillStyle = `hsl(${(performance.now() / 10) % 360} 80% 50%)`;
      pen.fillRect(0, 0, 160, 90);
    }, 30);
    if (video.current) video.current.srcObject = canvas.captureStream(30);
    return () => clearInterval(timer);
  }, []);
  return (
    <main style={{ height: 4000, paddingTop: 1500 }}>
      <div style={{ position: "fixed", top: 0 }}>
        <button type="button" onClick={playing ? pause : play}>
          {playing ? "Pause" : "Play"}
        </button>
        <output>{resting ?? "none"}</output>
      </div>
      <video ref={video} muted playsInline style={{ width: 320, height: 180 }} />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
