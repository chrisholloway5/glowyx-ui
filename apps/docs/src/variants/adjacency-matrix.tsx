import { AdjacencyMatrix } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type adjacencyMatrix from "../content/items/adjacency-matrix.ts";

const nodes = [
  { id: "mail", name: "Mail", group: "Shared" },
  { id: "web", name: "Web", group: "Fronts" },
  { id: "login", name: "Login", group: "Shared" },
  { id: "app", name: "App", group: "Fronts" },
  { id: "cart", name: "Cart", group: "Selling" },
];
const links = [
  { source: "web", target: "login", value: 4 },
  { source: "app", target: "login", value: 9 },
  { source: "web", target: "app", value: 2 },
  { source: "login", target: "mail", value: 7 },
  { source: "cart", target: "mail", value: 5 },
  { source: "app", target: "cart", value: 1 },
  { source: "web", target: "mail", value: 3 },
  { source: "login", target: "login", value: 6 },
];

export default function AdjacencyMatrixVariant({
  order,
  colorBy,
  directed,
  size,
  state,
}: CombinationOf<typeof adjacencyMatrix>) {
  return (
    <AdjacencyMatrix
      nodes={state === "empty" ? [] : nodes}
      links={state === "empty" ? [] : links}
      order={order}
      colorBy={colorBy}
      directed={directed === "one way"}
      size={size}
      value={state === "selected" ? "app>login" : undefined}
      label="Which service calls which"
      locale="en-US"
      className="w-72 max-w-full"
    />
  );
}
