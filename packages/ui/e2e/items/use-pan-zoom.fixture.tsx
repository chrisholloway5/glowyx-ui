// A drawing of 800 by 400 with a link and a field in it, in a frame of 400 by 300, on a page that scrolls.
import { usePanZoom } from "glowyx-ui";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server.browser";

function Plan() {
  const { view, frameRef, frameProps, contentRef, contentProps, zoomTo, fit } = usePanZoom({
    content: { width: 800, height: 400 },
  });
  return (
    <main style={{ height: 3000 }}>
      {/* biome-ignore lint/a11y/useSemanticElements: it holds no fields of a form. */}
      <div
        ref={frameRef}
        {...frameProps}
        role="group"
        aria-label="Plan"
        style={{ ...frameProps.style, width: 400, height: 300 }}
      >
        <div ref={contentRef} {...contentProps} data-testid="content">
          <a href="#kitchen" style={{ position: "absolute", left: "45%", top: "40%" }}>
            The kitchen
          </a>
          <input
            aria-label="Name"
            defaultValue="Some words"
            style={{ position: "absolute", left: "45%", top: "60%", width: 100 }}
          />
          <a href="#shed" style={{ position: "absolute", left: "80%", top: "85%" }}>
            Shed
          </a>
        </div>
      </div>
      <button type="button" onClick={() => zoomTo(3)}>
        Three
      </button>
      <button type="button" onClick={fit}>
        Fit
      </button>
      <output>{JSON.stringify(view)}</output>
    </main>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
const root = document.getElementById("root")!;
root.innerHTML = renderToString(<Plan />);
// The page as a server sent it, until the test says so.
Object.assign(window, { takeOver: () => hydrateRoot(root, <Plan />) });
