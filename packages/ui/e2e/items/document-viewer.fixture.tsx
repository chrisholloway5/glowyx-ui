// A document of twelve pages, each with a line of words over its picture, in a frame of 632 by 600 px.
import { DocumentViewer, type DocumentViewerProps } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const line = "The evening readings began in October";
const picture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000"><path fill="#eee" d="M0 0h800v1000H0z"/></svg>',
)}`;
const pages = Array.from({ length: 12 }, () => ({
  src: picture,
  width: 800,
  height: 1000,
  text: [
    { text: `${line}\n`, x: 100, y: 200, width: 500, height: 24 },
    { text: "and went on until March.", x: 100, y: 240, width: 300, height: 24 },
  ],
}));

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
const root = createRoot(document.getElementById("root")!);
const show = (props: Partial<DocumentViewerProps> = {}) =>
  root.render(
    <div id="place" style={{ width: 632, height: 649 }}>
      <DocumentViewer {...({ pages, ...props } as DocumentViewerProps)} className="h-full" />
    </div>,
  );
Object.assign(window, { showDocument: show });
show();
