import { Barcode, Card } from "glowyx-ui";

export default function BarcodeTicket() {
  return (
    <Card className="w-full max-w-sm flex-row items-center justify-between gap-4 p-5">
      <div className="min-w-0">
        <p className="font-semibold text-lg leading-snug">An evening of string quartets</p>
        <p className="mt-1 text-muted-foreground text-sm">18 March, doors 19:30</p>
        <p className="mt-3 text-sm">Row C, seat 11</p>
      </div>
      <Barcode value="SQ-180311" label="Ticket number" rotate={90} moduleWidth={1} height={48} />
    </Card>
  );
}
