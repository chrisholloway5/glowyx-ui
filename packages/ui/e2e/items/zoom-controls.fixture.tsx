// A drawing of 800 by 400 in a frame of 400 by 200 with the buttons over it, on a page that scrolls.
import { createRoot } from "react-dom/client";
import { ZoomControls } from "../../src/components/charts/zoom-controls.js";
import { usePanZoom } from "../../src/hooks/use-pan-zoom.js";

export function Plan() {
  const { view, frameRef, frameProps, contentRef, contentProps, zoomBy, fit, panBy } = usePanZoom({
    content: { width: 800, height: 400 },
    maxZoom: 3,
  });
  return (
    <main style={{ height: 2000, padding: 16 }}>
      <div data-testid="around" style={{ position: "relative", width: 400, maxWidth: "100%" }}>
        {/* biome-ignore lint/a11y/useSemanticElements: it holds no fields of a form. */}
        <div
          ref={frameRef}
          {...frameProps}
          role="group"
          aria-label="Plan"
          style={{ ...frameProps.style, height: 200, border: "1px solid" }}
        >
          <svg ref={contentRef} {...contentProps} viewBox="0 0 800 400" aria-hidden="true">
            <circle cx="400" cy="200" r="190" fill="none" stroke="currentColor" strokeWidth="4" />
            <circle cx="100" cy="80" r="30" fill="none" stroke="currentColor" strokeWidth="4" />
          </svg>
        </div>
        <ZoomControls
          label="Plan"
          view={view}
          zoomBy={zoomBy}
          fit={fit}
          panBy={panBy}
          maxZoom={3}
        />
      </div>
      <output>{JSON.stringify(view)}</output>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Plan />);
