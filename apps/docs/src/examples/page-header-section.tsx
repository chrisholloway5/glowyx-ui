import {
  PageHeader,
  PageHeaderAction,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderTitle,
} from "glowyx-ui";

const invoices = [
  { number: "2026-118", month: "November", amount: "€ 240.00" },
  { number: "2026-104", month: "October", amount: "€ 240.00" },
  { number: "2026-091", month: "September", amount: "€ 180.00" },
];

export default function PageHeaderSection() {
  return (
    <section aria-labelledby="invoices" className="w-full">
      <PageHeader size="sm" variant="line" className="mb-2">
        <PageHeaderTitle id="invoices" headingLevel={3}>
          Invoices
        </PageHeaderTitle>
        <PageHeaderDescription>One each month, on the first working day.</PageHeaderDescription>
        <PageHeaderActions>
          <PageHeaderAction>Download all</PageHeaderAction>
        </PageHeaderActions>
      </PageHeader>
      <ul className="m-0 list-none divide-y divide-border p-0">
        {invoices.map(({ number, month, amount }) => (
          <li key={number} className="flex flex-wrap justify-between gap-x-4 py-3 text-sm">
            <span>
              {month} <span className="text-muted-foreground">{number}</span>
            </span>
            <span className="tabular-nums">{amount}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
