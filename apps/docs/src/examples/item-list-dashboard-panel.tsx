import {
  Badge,
  Item,
  ItemContent,
  ItemDescription,
  ItemList,
  ItemMeta,
  ItemTitle,
  Link,
} from "glowyx-ui";

const orders = [
  { id: "1042", customer: "Ana Silva", state: "Paid", variant: "success", amount: "€120.00" },
  { id: "1041", customer: "Ben Okafor", state: "Due", variant: "warning", amount: "€64.50" },
  { id: "1040", customer: "Chloé Martin", state: "Paid", variant: "success", amount: "€210.00" },
  { id: "1039", customer: "Dev Patel", state: "Late", variant: "error", amount: "€35.00" },
  { id: "1038", customer: "Elif Kaya", state: "Paid", variant: "success", amount: "€82.00" },
] as const;

export default function ItemListDashboardPanel() {
  return (
    <section aria-labelledby="latest-orders" className="flex w-full max-w-md flex-col gap-3">
      <div className="flex items-baseline justify-between gap-4">
        <h3 id="latest-orders" className="font-semibold text-base">
          Latest orders
        </h3>
        <Link href="#orders" variant="quiet" className="text-sm">
          All orders
        </Link>
      </div>
      <ItemList variant="card" aria-labelledby="latest-orders">
        {orders.map((order) => (
          <Item key={order.id} href={`#${order.id}`}>
            <ItemContent>
              <ItemTitle>{order.customer}</ItemTitle>
              <ItemDescription>Order {order.id}</ItemDescription>
            </ItemContent>
            <ItemMeta>
              <Badge variant={order.variant}>{order.state}</Badge>
              <span className="text-end text-foreground sm:min-w-16 text-sm">{order.amount}</span>
            </ItemMeta>
          </Item>
        ))}
      </ItemList>
    </section>
  );
}
