import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  SplitLayout,
  SplitLayoutAside,
  SplitLayoutMain,
} from "glowyx-ui";

const goods = [
  { name: "Wool blanket, moss green", price: "£84.00" },
  { name: "Two mugs with a blue rim", price: "£26.00" },
  { name: "Beeswax candles, a box of six", price: "£18.00" },
  { name: "Linen tea towel", price: "£12.00" },
  { name: "Oak serving spoon", price: "£15.00" },
  { name: "Jar of heather honey", price: "£9.00" },
];

export default function SplitLayoutSticky() {
  return (
    // Stands for the page. In an app, leave this frame out.
    <div className="h-96 w-full overflow-y-auto rounded-xl border border-border bg-background p-4 sm:p-5">
      <SplitLayout asideWidth="16rem" stackBelow="sm">
        <SplitLayoutMain>
          <h3 className="font-semibold text-2xl">Your basket</h3>
          <ul className="mt-4 divide-y divide-border">
            {goods.map(({ name, price }) => (
              <li key={name} className="flex items-center gap-4 py-4">
                <span className="size-12 shrink-0 rounded-md bg-linear-to-br from-chart-1/20 to-chart-2/40" />
                <span className="min-w-0 flex-1">{name}</span>
                <span className="tabular-nums">{price}</span>
              </li>
            ))}
          </ul>
        </SplitLayoutMain>
        <SplitLayoutAside sticky aria-label="Your order">
          <Card>
            <CardHeader>
              <CardTitle>Your order</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-[1fr_auto] gap-y-2 text-sm">
                <dt className="text-muted-foreground">Six things</dt>
                <dd className="text-end tabular-nums">£164.00</dd>
                <dt className="text-muted-foreground">Delivery</dt>
                <dd className="text-end tabular-nums">£4.50</dd>
                <dt className="mt-2 font-semibold">To pay</dt>
                <dd className="mt-2 text-end font-semibold tabular-nums">£168.50</dd>
              </dl>
              <Button className="mt-5 w-full">Go to checkout</Button>
            </CardContent>
          </Card>
        </SplitLayoutAside>
      </SplitLayout>
    </div>
  );
}
