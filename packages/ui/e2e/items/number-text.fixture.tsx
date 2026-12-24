import { NumberText } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Scenes() {
  return (
    <main style={{ margin: 24 }}>
      <p>
        <NumberText data-testid="minus" value={-5.5} locale="en-US" />
      </p>
      <p>
        <NumberText data-testid="unit" value={12} unit="kilometer" locale="en-US" />
      </p>
      <p>
        <NumberText data-testid="hebrew" value={12} unit="kilometer" locale="he-IL" />
      </p>
      <p>
        <NumberText data-testid="hebrew-minus" value={-12} unit="kilometer" locale="he-IL" />
      </p>
      <p data-testid="narrow" style={{ width: 40 }}>
        in <NumberText value={-1240} unit="kilometer-per-hour" signed locale="en-US" />
      </p>
      <p data-testid="sentence">
        <NumberText value={1284000} compact locale="en-US" /> steps
      </p>
      <p data-testid="exact">
        <NumberText value="-12345678901234567890.25" locale="en-US" />,{" "}
        <NumberText value={-0.001} decimals={2} locale="en-US" />,{" "}
        <NumberText value={999950} compact locale="en-US" />,{" "}
        <NumberText value={999950} bytes="binary" label={null} locale="en-US" />,{" "}
        <NumberText value={3} unit="kWh" locale="en-US" />
      </p>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Scenes />);
