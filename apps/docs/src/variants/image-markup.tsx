import { type ImageMark, ImageMarkup } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type imageMarkup from "../content/items/image-markup.ts";

const screen = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><path fill="#fafafa" d="M0 0h800v600H0z"/><path fill="#d4d4d8" d="M0 0h800v56H0zM40 100h300v30H40zM40 160h720v18H40zM40 200h720v18H40z"/><path fill="#c4b5fd" d="M40 260h340v300H40z"/><path fill="#99f6e4" d="M420 260h340v300H420z"/></svg>',
)}`;
const at = (
  type: ImageMark["type"],
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
): ImageMark => ({ id: type, type, x, y, width, height, color });

const marks: Record<ImageMark["type"], ImageMark> = {
  arrow: at("arrow", 640, 480, -100, -120, "chart-1"),
  box: at("box", 60, 280, 300, 100, "chart-2"),
  pen: {
    ...at("pen", 60, 420, 300, 100, "chart-4"),
    points: [
      [60, 500],
      [130, 430],
      [200, 510],
      [270, 430],
      [350, 480],
    ],
  },
  text: { ...at("text", 440, 280, 0, 0, "chart-2"), text: "Too small" },
  number: at("number", 690, 480, 40, 40, "chart-1"),
  redact: at("redact", 40, 96, 300, 38, "foreground"),
};

export default function ImageMarkupVariant({ tool, state }: CombinationOf<typeof imageMarkup>) {
  const all = Object.values(marks);
  return (
    <ImageMarkup
      src={screen}
      label="A page of an app"
      readOnly={state === "readonly"}
      defaultTool={tool}
      defaultMarks={state === "readonly" || tool === "select" ? all : [marks[tool]]}
      className="w-96 max-w-full"
    />
  );
}
