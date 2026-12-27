// A film that this browser records itself, red and then blue, and what its pictures show: jsdom plays none.
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { useVideoStills } from "../../src/hooks/use-video-stills.js";

function record(): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 180;
  const pen = canvas.getContext("2d");
  const began = performance.now();
  let isOver = false;
  const draw = () => {
    if (!pen || isOver) return;
    pen.fillStyle = performance.now() - began < 1000 ? "#ff0000" : "#0000ff";
    pen.fillRect(0, 0, 320, 180);
    requestAnimationFrame(draw);
  };
  draw();
  const recorder = new MediaRecorder(canvas.captureStream(30));
  const parts: Blob[] = [];
  recorder.ondataavailable = ({ data }) => parts.push(data);
  recorder.start();
  setTimeout(() => {
    isOver = true;
    recorder.stop();
  }, 2000);
  return new Promise((resolve) => {
    recorder.onstop = () => resolve(new Blob(parts, { type: recorder.mimeType }));
  });
}

async function colourOf(blob: Blob) {
  const bitmap = await createImageBitmap(blob);
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const pen = canvas.getContext("2d");
  pen?.drawImage(bitmap, 0, 0);
  const [red = 0, , blue = 0] = pen?.getImageData(50, 30, 1, 1).data ?? [];
  return `${red > blue ? "red" : "blue"} ${bitmap.width}x${bitmap.height}`;
}

function Page() {
  const [film, setFilm] = useState<Blob | string>();
  const [colours, setColours] = useState("");
  const { stills, status, duration } = useVideoStills(film, { times: [1.6, 0.4, 99], width: 100 });
  useEffect(() => {
    if (status === "done") {
      Promise.all(stills.map(({ blob }) => colourOf(blob))).then((all) => setColours(all.join()));
    }
  }, [stills, status]);

  return (
    <>
      <button
        type="button"
        onClick={async () => {
          const film = await record();
          Object.assign(window, { film });
          setFilm(film);
        }}
      >
        Record
      </button>
      {["shut", "open"].map((name) => (
        <button key={name} type="button" onClick={() => setFilm(`https://${name}.test/film.webm`)}>
          {name}
        </button>
      ))}
      <button type="button" onClick={() => setFilm(new Blob(["no film"], { type: "video/mp4" }))}>
        Break
      </button>
      <p data-testid="status">{status}</p>
      <p data-testid="duration">{duration}</p>
      <output>{colours}</output>
      {stills.map(({ time, url }) => (
        <img key={time} src={url} alt="" />
      ))}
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
