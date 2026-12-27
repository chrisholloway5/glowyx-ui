import { BackLink } from "glowyx-ui";

export default function BackLinkButtons() {
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <div className="flex items-center gap-2 border-border border-b pb-3">
        <BackLink href="/orders" variant="icon" size="sm">
          Back to Orders
        </BackLink>
        <span className="font-medium">Order 20814</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-border border-b pb-3">
        <BackLink href="/orders" variant="button" size="sm">
          Orders
        </BackLink>
        <span className="text-muted-foreground text-sm">Sent on 12 December</span>
      </div>
    </div>
  );
}
