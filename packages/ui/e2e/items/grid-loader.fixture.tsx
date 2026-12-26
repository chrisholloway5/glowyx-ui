// Every grid in every size, on whole pixels to begin with: grid-loader.spec.ts looks at the cells.
import { GridLoader } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function App() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 60px)", gap: 20, padding: 20 }}>
      {(["sm", "md", "lg"] as const).flatMap((size) =>
        ([2, 3, 4, 5] as const).map((columns) => (
          <GridLoader key={`${size} ${columns}`} size={size} columns={columns} />
        )),
      )}
      <GridLoader pattern="shuffle" size="lg" data-testid="shuffle" />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
