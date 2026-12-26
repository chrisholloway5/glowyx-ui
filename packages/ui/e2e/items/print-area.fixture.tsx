// Pages as shops have them, with a part to print. print-area.spec.ts looks at each on paper.
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import { PrintArea, PrintButton } from "../../src/components/ui/print-area.js";

const lines = [
  { item: "Stoneware bowl, sand", amount: "£24.00" },
  { item: "Linen blanket, 130 by 180 cm", amount: "£68.00" },
  { item: "Two beeswax candles", amount: "£11.50" },
];

function Lines({ rows = lines, total = "£103.50" }: { rows?: typeof lines; total?: string }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Item</TableHead>
          <TableHead numeric>Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(({ item, amount }) => (
          <TableRow key={item}>
            <TableCell>{item}</TableCell>
            <TableCell numeric>{amount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell>Total</TableCell>
          <TableCell numeric>{total}</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}

/** An invoice on A4, under a header and above a cookie bar, as in most shops. */
export function Invoice({ rows, total }: { rows?: typeof lines; total?: string }) {
  return (
    <div className="glowyx mx-auto flex w-full max-w-2xl flex-col gap-4 text-foreground">
      <nav
        data-testid="menu"
        className="glowyx border-border border-b pb-3 text-muted-foreground text-sm"
      >
        Shop, Orders, Help
      </nav>
      <PrintArea
        id="invoice"
        title="Invoice 2041"
        data-testid="area"
        className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm"
      >
        <h2 className="glowyx font-semibold text-xl">Invoice 2041</h2>
        <p data-testid="date" className="glowyx mb-4 text-muted-foreground text-sm">
          24 December 2026, paid by card
        </p>
        <Lines {...(rows && { rows })} {...(total && { total })} />
        <p className="glowyx mt-4 text-sm">
          Questions? Ask in{" "}
          <a href="/help" className="glowyx text-primary underline underline-offset-4">
            the help pages
          </a>
          .
        </p>
      </PrintArea>
      <div className="glowyx flex flex-wrap items-center gap-3">
        <PrintButton for="invoice" variant="outline">
          Print the invoice
        </PrintButton>
        <p className="glowyx text-muted-foreground text-sm">
          No printer? Save it as a PDF in the dialog.
        </p>
      </div>
      <p data-testid="cookies" className="glowyx text-muted-foreground text-sm">
        We use two cookies.
      </p>
    </div>
  );
}

const many = Array.from({ length: 70 }, (_, row) => ({
  item: `Candle ${row + 1}`,
  amount: "£5.75",
}));

/** An invoice of several sheets. */
export function LongInvoice() {
  return <Invoice rows={many} total="£402.50" />;
}

/** A label for a parcel beside a page of advice, each on its own paper. */
export function ReturnLabel() {
  return (
    <div className="glowyx mx-auto grid w-full max-w-3xl grid-cols-2 gap-6 text-foreground">
      <div className="glowyx flex flex-col items-start gap-3">
        <div className="glowyx w-full rounded-lg border border-border border-dashed p-5">
          <PrintArea id="label" paper="label-a6" title="Return label 2041">
            <p data-testid="small-print" className="glowyx text-muted-foreground text-sm">
              Return 2041, one parcel
            </p>
            <p className="glowyx mt-3 text-lg">
              Returns desk
              <br />
              Brindle and Oak
              <br />4 Mill Lane
              <br />
              Brindlemoor BM1 4QT
            </p>
          </PrintArea>
        </div>
        <PrintButton for="label">Print the return label</PrintButton>
      </div>
      <div className="glowyx flex flex-col items-start gap-3">
        <PrintArea id="advice" paper="letter" title="How to pack a return">
          <h2 className="glowyx font-semibold text-lg">How to pack it</h2>
          <ol className="glowyx mt-2 ps-5 text-sm">
            <li>Wrap each bowl by itself.</li>
            <li>Fill the box, so that nothing moves.</li>
            <li>Cover older labels with the new one.</li>
          </ol>
        </PrintArea>
        <PrintButton for="advice" variant="outline">
          Print the advice
        </PrintButton>
      </div>
    </div>
  );
}

/** A receipt from a roll. */
export function Receipt() {
  return (
    <div className="glowyx mx-auto flex w-72 max-w-full flex-col items-center gap-4 text-foreground">
      <div className="glowyx w-full rounded-md border border-border bg-card p-4 text-card-foreground">
        <PrintArea id="receipt" paper="receipt-80mm" title="Receipt 87" className="text-sm">
          <p className="glowyx text-center font-semibold">Brindle and Oak</p>
          <p data-testid="small-print" className="glowyx text-center text-muted-foreground">
            Receipt 87, till 2
          </p>
          <dl className="glowyx border-border border-y py-3 tabular-nums">
            {lines.map(({ item, amount }) => (
              <div key={item} className="glowyx flex justify-between gap-4 py-1.5">
                <dt>{item}</dt>
                <dd>{amount}</dd>
              </div>
            ))}
          </dl>
          <p className="glowyx flex justify-between font-semibold tabular-nums">
            <span>Total</span>
            <span>£103.50</span>
          </p>
        </PrintArea>
      </div>
      <PrintButton for="receipt" size="sm" variant="secondary">
        Print the receipt
      </PrintButton>
    </div>
  );
}
