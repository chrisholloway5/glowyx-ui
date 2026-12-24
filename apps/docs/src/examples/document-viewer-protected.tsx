"use client";

import { type DocumentSource, DocumentSourceError, DocumentViewer } from "glowyx-ui";

const notes = [
  ["Minutes of the board", "The meeting began at six. All seven members were there."],
  ["Heating", "The new boiler comes in May. Until then the hall stays at 18 degrees."],
  ["Next meeting", "On the first Tuesday in June, in the small room upstairs."],
];

/** A source of your own: anything that can draw a page. For a PDF, createPdfSource makes one. */
const minutes: DocumentSource = {
  async load(_signal, password) {
    if (password !== "linden") throw new DocumentSourceError("password");
    return { title: "Minutes of the board", pages: notes.map(() => ({ width: 600, height: 420 })) };
  },
  async draw(index, canvas, scale) {
    const density = scale * window.devicePixelRatio;
    canvas.width = 600 * density;
    canvas.height = 420 * density;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.scale(density, density);
    context.fillStyle = "#27272a";
    context.font = "700 28px sans-serif";
    context.fillText(notes[index]?.[0] ?? "", 48, 80);
    context.font = "400 16px sans-serif";
    context.fillText(notes[index]?.[1] ?? "", 48, 124);
  },
  async text(index) {
    const [heading = "", line = ""] = notes[index] ?? [];
    return [
      { text: `${heading}\n`, x: 48, y: 56, width: heading.length * 14.5, height: 28 },
      { text: `${line}\n`, x: 48, y: 110, width: line.length * 7.2, height: 16 },
    ];
  },
  destroy() {},
};

export default function DocumentViewerProtected() {
  return (
    <div className="flex w-full flex-col gap-3">
      <p className="text-muted-foreground text-sm">The password is “linden”.</p>
      <DocumentViewer source={minutes} label="Minutes" className="h-96" />
    </div>
  );
}
