import { DotMap } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const points = [
  { id: "lon", name: "London", longitude: -0.1, latitude: 51.5 },
  { id: "par", name: "Paris", longitude: 2.4, latitude: 48.9 },
  { id: "syd", name: "Sydney", longitude: 151.2, latitude: -33.9 },
];

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ padding: 16 }}>
    <DotMap
      points={points}
      label="Offices"
      defaultValue={null}
      pulse="selected"
      data-testid="map"
    />
    <DotMap decorative points={points} data-testid="picture" />
  </main>,
);
