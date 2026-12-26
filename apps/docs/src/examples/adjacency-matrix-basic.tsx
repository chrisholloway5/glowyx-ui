import { AdjacencyMatrix } from "glowyx-ui";

const services = [
  { id: "web", name: "Web shop", group: "Fronts" },
  { id: "app", name: "Phone app", group: "Fronts" },
  { id: "desk", name: "Help desk", group: "Fronts" },
  { id: "cart", name: "Cart", group: "Selling" },
  { id: "prices", name: "Prices", group: "Selling" },
  { id: "orders", name: "Orders", group: "Selling" },
  { id: "billing", name: "Billing", group: "Money" },
  { id: "refunds", name: "Refunds", group: "Money" },
  { id: "mail", name: "Mail", group: "Shared" },
  { id: "search", name: "Search", group: "Shared" },
  { id: "login", name: "Login", group: "Shared" },
];

const calls = [
  { source: "web", target: "cart", value: 42 },
  { source: "web", target: "prices", value: 58 },
  { source: "web", target: "search", value: 71 },
  { source: "web", target: "login", value: 24 },
  { source: "app", target: "cart", value: 31 },
  { source: "app", target: "prices", value: 39 },
  { source: "app", target: "search", value: 47 },
  { source: "app", target: "login", value: 29 },
  { source: "desk", target: "orders", value: 12 },
  { source: "desk", target: "refunds", value: 6 },
  { source: "desk", target: "login", value: 4 },
  { source: "cart", target: "prices", value: 64 },
  { source: "cart", target: "orders", value: 18 },
  { source: "orders", target: "billing", value: 18 },
  { source: "orders", target: "prices", value: 21 },
  { source: "orders", target: "mail", value: 19 },
  { source: "billing", target: "mail", value: 16 },
  { source: "billing", target: "refunds", value: 3 },
  { source: "refunds", target: "billing", value: 6 },
  { source: "refunds", target: "mail", value: 6 },
  { source: "login", target: "mail", value: 9 },
];

export default function AdjacencyMatrixBasic() {
  return (
    <AdjacencyMatrix
      nodes={services}
      links={calls}
      label="Which service calls which"
      linkLabel="{from} calls {to} {value} times a second"
      noLinkLabel="{from} doesn't call {to}"
      valueLabel="Calls a second"
      locale="en-US"
      className="w-full max-w-lg"
    />
  );
}
