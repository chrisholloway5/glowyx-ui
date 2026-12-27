import { JsonViewer } from "glowyx-ui";

const cities = ["Porto", "Lisbon", "Braga", "Faro", "Coimbra"];
const orders = Array.from({ length: 240 }, (_, i) => ({
  id: 1000 + i,
  city: cities[i % cities.length],
  total: 20 + ((i * 37) % 180),
  status: i % 9 === 4 ? "refunded" : "paid",
}));

export default function JsonViewerSearch() {
  return (
    <JsonViewer
      value={{ page: 1, orders }}
      label="Orders"
      toolbar
      defaultSearch="refunded"
      className="h-96 w-full max-w-lg"
    />
  );
}
