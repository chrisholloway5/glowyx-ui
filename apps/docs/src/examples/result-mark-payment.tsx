import { buttonVariants, Card, CardContent, CardFooter, ResultMark } from "glowyx-ui";

const facts = [
  { name: "Order", value: "2048-117" },
  { name: "Paid", value: "€64.00" },
  { name: "Arrives", value: "Tuesday, 12 January" },
];

export default function ResultMarkPayment() {
  return (
    <Card className="w-full max-w-sm">
      <CardContent className="flex flex-col items-center gap-6 pt-6 text-center">
        <ResultMark variant="seal" size="lg" />
        <div className="grid gap-1">
          <h3 className="text-xl font-semibold">Payment received</h3>
          <p className="text-sm text-muted-foreground">
            Thank you. A receipt is on its way to your inbox.
          </p>
        </div>
        <dl className="grid w-full gap-2 border-t border-border pt-5 text-sm">
          {facts.map(({ name, value }) => (
            <div key={name} className="flex flex-wrap justify-between gap-x-4">
              <dt className="text-muted-foreground">{name}</dt>
              <dd className="font-medium tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
      <CardFooter>
        <a href="#order" className={buttonVariants({ className: "w-full" })}>
          View your order
        </a>
      </CardFooter>
    </Card>
  );
}
