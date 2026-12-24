// First letters in an app without Tailwind, for drop-cap.spec.ts.
import { DropCap } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const text =
  "Harbours freeze from the edges, and that winter ours froze all the way across. For eleven days the whole town walked to work over the ice, and a baker sold hot rolls in the middle of it.";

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
