import { Button, StickyBar } from "glowyx-ui";

const facts = [
  ["Board", "Solid ash, oiled"],
  ["Size", "42 by 28 cm, 2 cm thick"],
  ["Weight", "1.6 kg"],
  ["Care", "Wipe it, dry it standing up, oil it twice a year"],
];

export default function StickyBarBuy() {
  return (
    // Stands for the screen of a phone.
    <div className="h-110 w-full max-w-xs overflow-y-auto rounded-2xl border border-border bg-background">
      <div
        role="img"
        aria-label="A chopping board on a kitchen table"
        className="h-52 bg-linear-to-br from-chart-1/25 to-chart-3/40"
      />
      <div className="p-5">
        <h3 className="font-semibold text-xl">Ash chopping board</h3>
        <p className="mt-2 text-muted-foreground text-sm leading-6">
          Cut from one piece, so nothing can come apart in the wash. The groove on one side holds
          the juice of two tomatoes. The other side is plain, for bread.
        </p>
        <dl className="mt-5 divide-y divide-border text-sm">
          {facts.map(([name, value]) => (
            <div key={name} className="flex justify-between gap-6 py-3">
              <dt className="text-muted-foreground">{name}</dt>
              <dd className="text-end">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <StickyBar
        edge="bottom"
        variant="surface"
        className="flex items-center justify-between gap-4 px-5 py-3"
      >
        <p>
          <span className="block font-semibold tabular-nums">£38.00</span>
          <span className="block text-muted-foreground text-xs">Free delivery</span>
        </p>
        <Button>Add to basket</Button>
      </StickyBar>
    </div>
  );
}
