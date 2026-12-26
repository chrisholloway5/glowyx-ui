import {
  Item,
  ItemContent,
  ItemDescription,
  ItemList,
  ItemMeta,
  ItemTitle,
  ParcelStateIcon,
} from "glowyx-ui";

const orders = [
  { name: "Desk lamp", ordered: "2 June", state: "moving", words: "Arrives today" },
  { name: "Wool blanket", ordered: "29 May", state: "delivered", words: "Delivered" },
  { name: "Tea pot", ordered: "28 May", state: "problem", words: "Address unclear" },
  { name: "Running shoes", ordered: "20 May", state: "returned", words: "Coming back" },
] as const;

const colors: Partial<Record<(typeof orders)[number]["state"], string>> = {
  delivered: "text-success",
  problem: "text-destructive",
};

export default function ParcelStateIconOrders() {
  return (
    <ItemList variant="card" aria-label="Orders" className="max-w-md">
      {orders.map(({ name, ordered, state, words }) => (
        <Item key={name}>
          <ItemContent>
            <ItemTitle>{name}</ItemTitle>
            <ItemDescription>Ordered on {ordered}</ItemDescription>
          </ItemContent>
          <ItemMeta className="flex items-center gap-2 text-foreground">
            <ParcelStateIcon state={state} className={colors[state]} />
            {words}
          </ItemMeta>
        </Item>
      ))}
    </ItemList>
  );
}
