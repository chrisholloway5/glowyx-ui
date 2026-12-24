import { ColorSwatchPicker } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const colors = Array.from({ length: 14 }, (_, index) => ({
  value: `hsl(${index * 25} 70% 45%)`,
  name: `Colour ${index + 1}`,
}));

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ display: "grid", gap: 20, padding: 20 }}>
    <ColorSwatchPicker aria-label="Rows" name="rows" size="lg" columns={7} colors={colors} />
    <ColorSwatchPicker aria-label="Wraps" name="wraps" colors={colors} />
    <ColorSwatchPicker aria-label="Bar" shape="bar" colors={colors.slice(0, 5)} />
  </main>,
);
