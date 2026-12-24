import {
  MoneyProvider,
  OrderCard,
  OrderCardActions,
  OrderCardHeader,
  OrderCardItems,
  SampleGood,
} from "glowyx-ui";

const orders = [
  {
    number: "10482",
    placedAt: "2026-12-18",
    status: { label: "Arrives Tuesday", tone: "info" },
    total: "96.50",
    items: [
      { name: "Linen shirt", image: <SampleGood good="shirt" /> },
      { name: "Stoneware bowl", image: <SampleGood good="bowl" /> },
    ],
  },
  {
    number: "10117",
    placedAt: "2026-09-02",
    status: { label: "Delivered 5 September", tone: "success" },
    total: "248.00",
    items: [
      { name: "Oak chair", image: <SampleGood good="chair" />, quantity: 2 },
      { name: "Wool blanket", image: <SampleGood good="blanket" /> },
      { name: "Desk lamp", image: <SampleGood good="lamp" /> },
      { name: "Blue mug", image: <SampleGood good="mug" /> },
      { name: "Fern", image: <SampleGood good="plant" />, quantity: 3 },
    ],
  },
  {
    number: "09655",
    placedAt: "2026-03-06",
    status: { label: "Returned 21 March" },
    total: "79.00",
    items: [{ name: "Canvas shoes", image: <SampleGood good="shoe" /> }],
  },
] as const;

export default function OrderCardList() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <ul className="flex w-full max-w-3xl flex-col gap-3">
        {orders.map(({ items, ...order }) => (
          <li key={order.number}>
            <OrderCard {...order} href={`#order-${order.number}`} variant="row" size="sm">
              <OrderCardHeader />
              <OrderCardItems items={items} />
              <OrderCardActions
                fold={1}
                actions={[
                  { label: "Buy again", variant: "ghost", onClick: () => {} },
                  { label: "Get the invoice", href: "#invoice" },
                  { label: "Return items", href: "#return" },
                ]}
              />
            </OrderCard>
          </li>
        ))}
      </ul>
    </MoneyProvider>
  );
}
