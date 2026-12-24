// First letters in an app without Tailwind, for drop-cap.spec.ts.
import { DropCap } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const text =
  "Harbours freeze from the edges, and that winter ours froze all the way across. For eleven days the whole town walked to work over the ice, and a baker sold hot rolls in the middle of it.";

/** Arial with more room above it than below, as Segoe UI and many others are made. */
const lowFont = `@font-face {
  font-family: Low;
  src: local("Arial"), local("Liberation Sans");
  ascent-override: 108%;
  descent-override: 25%;
}`;

function Page() {
  return (
    <main style={{ width: 360, padding: "0 140px", fontSize: 18, lineHeight: 1.6 }}>
      {(["Georgia", "Arial"] as const).map((font) => (
        <div key={font} data-testid={font} style={{ fontFamily: font }}>
          <DropCap>{text}</DropCap>
        </div>
      ))}
      <div data-testid="box">
        <DropCap variant="box">{text}</DropCap>
      </div>
      <style>{lowFont}</style>
      {([2, 3, 4, 5] as const).map((lines) =>
        [14, 32].map((size) => (
          <div
            key={`${lines} ${size}`}
            data-testid={`low-${lines}-${size}`}
            style={{ width: size * 22, fontFamily: "Low", fontSize: size, lineHeight: 1.45 }}
          >
            <DropCap variant="box" lines={lines}>
              {text}
            </DropCap>
          </div>
        )),
      )}
      <div data-testid="margin">
        <DropCap variant="margin">{text}</DropCap>
      </div>
      <div data-testid="short" style={{ width: 330 }}>
        <DropCap lines={5} style={{ margin: 0 }}>
          Hot rolls were sold in the middle of the ice, all day.
        </DropCap>
        <p style={{ margin: 0 }}>The next paragraph.</p>
      </div>
      <div data-testid="arabic" lang="ar">
        <DropCap>{text}</DropCap>
      </div>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
