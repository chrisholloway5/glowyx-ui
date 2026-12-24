import { createRoot } from "react-dom/client";
import { backgroundClasses, quietAttribute, quietCss } from "../../src/lib/background-frame.js";

const zones = ["center", "start", "end", "top", "bottom"] as const;

/** Black sheets on white: how grey one is says how much of a mark is left there. */
function App() {
  return (
    <>
      <style>{quietCss("[data-glowyx-sheet]", "[data-sheet-marks]")}</style>
      {zones.map((zone) => (
        <div
          key={zone}
          data-testid={zone}
          style={{ position: "relative", isolation: "isolate", height: "var(--height)" }}
        >
          <div
            className={backgroundClasses}
            data-glowyx-sheet=""
            data-quiet={quietAttribute(zone)}
            // Without Tailwind, whose utilities the prebuilt styles have only once an effect uses them.
            style={{ position: "absolute", inset: 0 }}
          >
            <div data-sheet-marks="" style={{ height: "100%", background: "#000" }} />
          </div>
        </div>
      ))}
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
