import { Separator } from "glowyx-ui";

export default function SeparatorBasic() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 text-sm">
      <p className="font-medium">Order #5217</p>
      <div className="flex justify-between gap-4">
        <span className="text-muted-foreground">Subtotal</span>
        <span className="tabular-nums">$48.00</span>
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-muted-foreground">Shipping</span>
        <span className="tabular-nums">$4.00</span>
      </div>
      <Separator />
      <div className="flex justify-between gap-4 font-medium">
        <span>Total</span>
        <span className="tabular-nums">$52.00</span>
      </div>
      <div className="flex h-4 items-center gap-3 text-muted-foreground text-xs">
        <span>Paid</span>
        <Separator orientation="vertical" />
        <span>Ships Friday</span>
        <Separator orientation="vertical" />
        <span>Free returns</span>
      </div>
    </div>
  );
}
