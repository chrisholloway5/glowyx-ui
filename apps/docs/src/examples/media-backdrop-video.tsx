"use client";

import {
  Backdrop,
  BackdropContent,
  BackdropLayer,
  BackdropPause,
  Heading,
  MediaBackdrop,
  Text,
} from "glowyx-ui";
import { useEffect, useState } from "react";

/** How long the film is, in seconds. At its end every wave is where it began. */
const length = 5;
const sky = [
  { color: "#aab6f6", outline: "M0 0H960V540H0z" },
  { color: "#ffe9c7", outline: "M620 110a44 44 0 1 0 88 0a44 44 0 1 0-88 0z" },
];
const waves = ["#93acf0", "#7593ea", "#587be2", "#4064d4", "#2d4fbd", "#2040a0"];

/** The sea at a moment, in a picture of 960 by 540: the sky, the sun and the outline of each wave. */
const sea = (time: number) => [
  ...sky,
  ...waves.map((color, i) => {
    const turn = (time / length) * 2 * Math.PI + i;
    const x = (((time / length) * (i % 2 ? 480 : -480)) % 480) - 480;
    const y = 240 + i * 52 + Math.sin(turn) * 10;
    const swell = 34 + Math.cos(turn) * 12;
    return { color, outline: `M${x} ${y}q120-${swell} 240 0${"t240 0".repeat(7)}V540H${x}z` };
  }),
];

const poster = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">${sea(0)
    .map(({ color, outline }) => `<path fill="${color}" d="${outline}"/>`)
    .join("")}</svg>`,
)}`;

/** Films the sea here, so that nothing has to be loaded. Yours is a file: src="/sea.mp4". */
function useFilm(): string | undefined {
  const [src, setSrc] = useState<string>();

  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 540;
    const pen = canvas.getContext("2d");
    const stream = canvas.captureStream?.(30);
    if (!pen || !stream || typeof MediaRecorder === "undefined") return;

    const start = performance.now();
    const draw = () => {
      for (const { color, outline } of sea((performance.now() - start) / 1000)) {
        pen.fillStyle = color;
        pen.fill(new Path2D(outline));
      }
    };
    draw();
    const timer = setInterval(draw, 33);

    let film = "";
    const recorder = new MediaRecorder(stream);
    recorder.ondataavailable = ({ data }) => {
      film = URL.createObjectURL(data);
      setSrc(film);
    };
    recorder.start();
    const end = setTimeout(() => {
      clearInterval(timer);
      recorder.stop();
    }, length * 1000);
    return () => {
      clearTimeout(end);
      clearInterval(timer);
      recorder.ondataavailable = null;
      if (recorder.state !== "inactive") recorder.stop();
      URL.revokeObjectURL(film);
    };
  }, []);

  return src;
}

export default function MediaBackdropVideo() {
  return (
    <Backdrop surface="dark" height="hero" className="w-full justify-end rounded-lg">
      <BackdropLayer>
        <MediaBackdrop src={useFilm()} poster={poster} scrim="bottom" />
      </BackdropLayer>
      <BackdropContent>
        <Heading level={3} size="display-md">
          Swim before breakfast
        </Heading>
        <Text size="lead" tone="default">
          We meet at six on the long pier, in any weather but fog.
        </Text>
      </BackdropContent>
      <BackdropPause />
    </Backdrop>
  );
}
