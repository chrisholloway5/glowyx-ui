// A picture of 300 by 200 in a place whose edges the test chooses. The page is high enough to scroll.
import { ImageMagnifier, type ImageMagnifierProps } from "glowyx-ui";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

const squares = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><path fill="#fff" d="M0 0h900v600H0z"/><path fill="#27407a" d="M0 0h300v300H0zM600 0h300v300H600zM300 300h300v300H300z"/></svg>',
)}`;

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
const root = createRoot(document.getElementById("root")!);
flushSync(() => root.render(<p>No picture yet</p>));

Object.assign(window, {
  showMagnifier: (props: Partial<ImageMagnifierProps> = {}, end = false) =>
    root.render(
      <div
        style={{
          display: "flex",
          height: 3000,
          paddingTop: 100,
          justifyContent: end ? "flex-end" : "flex-start",
        }}
      >
        <div style={{ width: 300, maxWidth: "100%" }}>
          <ImageMagnifier
            {...props}
            src={squares}
            alt="Blue and white squares"
            width={300}
            height={200}
          />
        </div>
      </div>,
    ),
});
