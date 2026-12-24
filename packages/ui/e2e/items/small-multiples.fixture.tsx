import { SmallMultiples } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const cities = ["Leeds", "York", "Hull", "Ripon", "Selby", "Whitby", "Skipton"];
const rows = cities.flatMap((city, c) =>
  ["Jan", "Feb", "Mar"].map((month, m) => ({ city, month, orders: 10 * (c + 1) + 5 * m })),
);

createRoot(document.getElementById("root") as HTMLElement).render(
  <SmallMultiples
    data={rows}
    index="month"
    groupKey="city"
    series={[{ key: "orders", label: "Orders" }]}
    label="Orders by city"
    locale="en-US"
    animate="none"
    defaultValue={null}
  />,
);
