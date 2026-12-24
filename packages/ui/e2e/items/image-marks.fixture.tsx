import { type ImageMark, ImageMarks, markColors, paintMarks } from "glowyx-ui";
import { useEffect, useRef } from "react";

const mark = (
  type: ImageMark["type"],
  [x, y, width, height]: [number, number, number, number],
  color = "chart-1",
  more: Partial<ImageMark> = {},
): ImageMark => ({ id: `${type} ${x} ${y}`, type, x, y, width, height, color, ...more });

const size = { width: 800, height: 600 };
const marks = [
  mark("box", [40, 40, 220, 120]),
  mark("arrow", [420, 200, -140, -80], "chart-2"),
  mark("pen", [0, 0, 0, 0], "chart-5", {
    points: Array.from({ length: 20 }, (_, i) => [450 + i * 15, 100 + 40 * Math.sin(i / 2)]),
  }),
  mark("number", [40, 220, 0, 0], "chart-4"),
  mark("number", [120, 220, 0, 0], "chart-4", { text: "1200" }),
  mark("text", [40, 300, 260, 0], "chart-2", { text: "The date on this ticket is wrong" }),
  mark("text", [340, 300, 200, 0], "chart-1", { text: "日付が間違っています。直してください" }),
  mark("text", [580, 300, 200, 0], "chart-5", { text: "التاريخ على هذه التذكرة خاطئ" }),
  mark("text", [40, 480, 300, 0], "chart-1", { text: "WWWWWWWWWWWWWWWW MMMM @@@@ %%%%" }),
  mark("text", [380, 480, 300, 0], "chart-3", { text: "Straßenbahnhaltestelle 🚲👩‍🚀🇳🇱 ok" }),
  mark("redact", [600, 200, 120, 60]),
];

const ground = "linear-gradient(90deg, #7c8aa5 50%, #e8d9b5 50%)";

/** The marks on the screen, and beside them the same painted. */
export function Both() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context || !box.current) return;
    context.fillStyle = "#7c8aa5";
    context.fillRect(0, 0, 400, 600);
    context.fillStyle = "#e8d9b5";
    context.fillRect(400, 0, 400, 600);
    paintMarks(context, marks, markColors(box.current, marks));
  }, []);
  return (
    <div data-glowyx-image-marks="" style={{ display: "grid", width: 800, letterSpacing: 3 }}>
      <div
        ref={box}
        data-testid="screen"
        style={{ position: "relative", ...size, background: ground }}
      >
        <ImageMarks marks={marks} {...size} />
      </div>
      <canvas ref={canvas} data-testid="file" {...size} />
    </div>
  );
}

/** A red picture at a third of its size, with a bar over a part of it. */
export function Shrunk() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    context.resetTransform();
    context.fillStyle = "#f00";
    context.fillRect(0, 0, 200, 150);
    context.scale(1 / 3, 1 / 3);
    paintMarks(context, [mark("redact", [100, 100, 100, 100])], {}, { width: 600, height: 450 });
  }, []);
  return <canvas ref={canvas} width={200} height={150} data-glowyx-image-marks="" />;
}
