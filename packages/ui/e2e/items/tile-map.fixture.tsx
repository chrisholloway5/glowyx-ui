import { TileMap } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const data = [
  { state: "CA", share: 0.3 },
  { state: "TX", share: 0.2 },
  { state: "NY", share: 0.4 },
];

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ padding: 16 }}>
    <TileMap
      data={data}
      index="state"
      series={{ key: "share", label: "Members" }}
      layout="us-states"
      label="Members"
      locale="en-US"
      defaultValue={null}
    />
  </main>,
);
