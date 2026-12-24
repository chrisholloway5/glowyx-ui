import { MaskPainter, type MaskPainterHandle, type MaskPainterProps } from "glowyx-ui";
import { createRef, useState } from "react";
import { createRoot } from "react-dom/client";

const painter = createRef<MaskPainterHandle>();
const picture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><path fill="#cde" d="M0 0h1200v800H0z"/></svg>',
)}`;

/** The mask's pixels: how large it is, which colours are in it, and what is at each of the places. */
async function read(places: [number, number][], marked?: "white" | "black" | "transparent") {
  const file = await painter.current?.toBlob({ marked });
  if (!file) throw new Error("There is no painter");
  const bitmap = await createImageBitmap(file.blob);
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const context = canvas.getContext("2d") as OffscreenCanvasRenderingContext2D;
  context.drawImage(bitmap, 0, 0);
  const all = new Uint32Array(context.getImageData(0, 0, canvas.width, canvas.height).data.buffer);
  return {
    size: [bitmap.width, bitmap.height],
    colours: [...new Set(all)].map((one) => one.toString(16)).sort(),
    at: places.map(([x, y]) => (all[y * bitmap.width + x] as number).toString(16)),
    hash: all.reduce((sum, one, at) => (Math.imul(sum, 31) + one + at) | 0, 7),
    marked: all.reduce((sum, one) => sum + (one === 0xffffffff ? 1 : 0), 0),
  };
}

function App() {
  const [props, setProps] = useState<Partial<MaskPainterProps>>({});
  const [changes, setChanges] = useState<string[]>([]);
  Object.assign(window, { read, setProps, painter });
  return (
    <div style={{ width: 600 }}>
      <MaskPainter
        src={picture}
        alt="Nothing much"
        actionsRef={painter}
        onMaskChange={({ empty }) => setChanges((all) => [...all, empty ? "empty" : "marked"])}
        {...props}
      />
      <output data-testid="changes">{changes.join(" ")}</output>
    </div>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
