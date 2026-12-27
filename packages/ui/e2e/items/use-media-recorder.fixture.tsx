// A real recording of a canvas, played again: jsdom has neither.
import { StrictMode, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { useMediaRecorder } from "../../src/hooks/use-media-recorder.js";

function Page() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [answer, setAnswer] = useState("");
  const [size, setSize] = useState("");
  const [url, setUrl] = useState<string>();
  const { state, error, start, pause, resume, stop } = useMediaRecorder({
    onComplete: (film, { duration, type }) => {
      setAnswer(`${film.size > 500} ${Math.round(duration / 100)} ${type.split(";")[0]}`);
      setUrl(URL.createObjectURL(film));
    },
  });

  const record = () => {
    const element = canvas.current;
    const pen = element?.getContext("2d");
    if (!element || !pen) return;
    const draw = () => {
      pen.fillStyle = `hsl(${performance.now() % 360} 80% 50%)`;
      pen.fillRect(0, 0, 160, 90);
      requestAnimationFrame(draw);
    };
    draw();
    start(element.captureStream(30));
  };

  return (
    <>
      <canvas ref={canvas} width={160} height={90} />
      <button type="button" onClick={record}>
        Record
      </button>
      <button type="button" onClick={pause}>
        Pause
      </button>
      <button type="button" onClick={resume}>
        Go on
      </button>
      <button type="button" onClick={stop}>
        Stop
      </button>
      <p data-testid="state">{error ?? state}</p>
      <output>{answer}</output>
      {url && (
        // biome-ignore lint/a11y/useMediaCaption: a test's film without a sound.
        <video
          src={url}
          onLoadedData={({ currentTarget: { videoWidth, videoHeight } }) =>
            setSize(`${videoWidth}x${videoHeight}`)
          }
        />
      )}
      <p data-testid="size">{size}</p>
    </>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <Page />
    </StrictMode>,
  );
}
