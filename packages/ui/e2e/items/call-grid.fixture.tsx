import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { CallGrid, type CallPerson } from "../../src/components/ui/call-grid.js";

/** A camera that films a colour, and changes it so that there is something to send. */
function film(): MediaStream | null {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 90;
  const context = canvas.getContext("2d") as CanvasRenderingContext2D;
  setInterval(() => {
    context.fillStyle = `hsl(${Math.random() * 360} 60% 50%)`;
    context.fillRect(0, 0, 160, 90);
  }, 40);
  // WebKit on Windows has no streams at all.
  return canvas.captureStream?.(25) ?? null;
}

const people = (count: number): CallPerson[] =>
  Array.from({ length: count }, (_, index) => ({ id: `p${index}`, name: `Person ${index + 1}` }));

function App() {
  const [camera, setCamera] = useState<MediaStream | null>(null);
  useEffect(() => setCamera(film()), []);
  return (
    <main style={{ display: "grid", gap: 16 }}>
      <div data-testid="wide" style={{ width: 900, height: 500 }}>
        <CallGrid people={people(5)} label="Wide" />
      </div>
      <div data-testid="tall" style={{ width: 300, height: 700 }}>
        <CallGrid people={people(5)} label="Tall" />
      </div>
      <div data-testid="free" style={{ width: 800 }}>
        <CallGrid people={people(2)} label="Free" />
      </div>
      <div
        data-testid="columns"
        style={{ width: 700, display: "grid", gridTemplateColumns: "1fr 1fr" }}
      >
        <div style={{ height: 500 }}>
          <CallGrid people={people(3)} label="In a column" />
        </div>
        <p>Beside it</p>
      </div>
      <div style={{ width: 600 }}>
        <CallGrid layout="strip" people={people(8)} label="Strip" />
      </div>
      <div data-testid="live" style={{ width: 600, height: 400 }}>
        <CallGrid
          people={people(3).map((person) =>
            person.id === "p1" ? { ...person, stream: camera } : person,
          )}
          label="Live"
        />
      </div>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
