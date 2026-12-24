import { GeneratedImage, GeneratedImageActions, GeneratedImageGroup } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const picture = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><path fill="${color}" d="M0 0h300v200H0z"/></svg>`,
  )}`;

const steps = [
  { status: "pending" },
  { status: "running", progress: 40, previewSrc: picture("green") },
  { status: "running", progress: 80, previewSrc: picture("blue") },
  { status: "done", src: picture("red") },
] as const;

function App() {
  const [step, setStep] = useState(0);
  return (
    <div style={{ padding: 40 }}>
      <button type="button" onClick={() => setStep(step + 1)}>
        Next
      </button>
      <div data-testid="one">
        <GeneratedImage {...steps[step]} ratio={1.5} alt="One colour">
          <GeneratedImageActions fileName="colour" onRegenerate={() => setStep(0)} />
        </GeneratedImage>
      </div>
      <p data-testid="below">Below</p>
      <GeneratedImageGroup label="Versions" defaultValue="a" count={4}>
        <GeneratedImage src={picture("red")} alt="Red" value="a" />
        <GeneratedImage src={picture("green")} alt="Green" value="b">
          <GeneratedImageActions fileName="green" />
        </GeneratedImage>
      </GeneratedImageGroup>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
