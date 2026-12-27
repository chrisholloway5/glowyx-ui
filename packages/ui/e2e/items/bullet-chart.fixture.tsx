import { BulletChart } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const data = Array.from({ length: 40 }, (_, i) => ({
  name: i === 0 ? "A rather long name of a measure" : `Measure ${i}`,
  now: 1000 + i * 137,
  goal: 4000,
}));

createRoot(document.getElementById("root") as HTMLElement).render(
  <BulletChart
    label="Measures"
    data={data}
    index="name"
    valueKey="now"
    targetKey="goal"
    bands={[2000, 4000, 6000]}
    locale="en-US"
  />,
);
