"use client";

import {
  type DataColumn,
  DataTable,
  DescriptionList,
  RecordPanel,
  RecordPanelBody,
  useDataTable,
  useRecordPanel,
} from "glowyx-ui";

interface Order {
  id: string;
  customer: string;
  total: number;
  street: string;
  town: string;
  lines: [what: string, count: number][];
}

const orders: Order[] = [
  {
    id: "4071",
    customer: "Mill Street Café",
    total: 86.4,
    street: "Mill Street 4",
    town: "28195 Bremen",
    lines: [
      ["Rye flour, 25 kg", 2],
      ["Sea salt, 5 kg", 1],
    ],
  },
  {
    id: "4070",
    customer: "Noa's Kitchen",
    total: 212,
    street: "Harbour Road 17",
    town: "26122 Oldenburg",
    lines: [
      ["Spelt flour, 25 kg", 4],
      ["Olive oil, 5 l", 3],
      ["Yeast, 500 g", 12],
    ],
  },
  {
    id: "4069",
    customer: "School No. 12",
    total: 54.9,
    street: "Lindenallee 80",
    town: "28203 Bremen",
    lines: [["Oats, 10 kg", 3]],
  },
  {
    id: "4068",
    customer: "Bakery Winter",
    total: 1340,
    street: "Market Square 2",
    town: "21614 Buxtehude",
    lines: [
      ["Wheat flour, 25 kg", 40],
      ["Butter, 10 kg", 6],
    ],
  },
  {
    id: "4067",
    customer: "Anna Lind",
    total: 18.5,
    street: "Deichweg 9",
    town: "27568 Bremerhaven",
    lines: [["Rye flour, 5 kg", 2]],
  },
];

const euros = new Intl.NumberFormat("en", { style: "currency", currency: "EUR" });
const columns: DataColumn<Order>[] = [
  { id: "customer", header: "Customer", rowHeader: true, sortable: true },
  {
    id: "total",
    header: "Total",
    align: "end",
    sortable: true,
    cell: ({ total }) => <span suppressHydrationWarning>{euros.format(total)}</span>,
  },
];

export default function RecordPanelOrder() {
  const table = useDataTable({
    rows: orders,
    columns,
    getRowId: ({ id }) => id,
    defaultState: { pageSize: "all" },
  });
  const panel = useRecordPanel({ table, defaultValue: "4070" });

  return (
    // In an app leave `mode` and the classes for a narrow box out: then a drawer takes over there.
    <div className="@container w-full max-w-4xl">
      <div className="flex flex-col gap-y-4 @2xl:flex-row">
        <DataTable table={table} label="Orders" features={[panel.feature]} className="pe-1" />
        <RecordPanel
          panel={panel}
          mode="beside"
          size="sm"
          className="@max-2xl:w-full @max-2xl:max-w-none @max-2xl:border-s-0 @max-2xl:border-t"
          title={({ customer }) => customer}
        >
          {({ id, total, street, town, lines }) => (
            <RecordPanelBody className="flex flex-col gap-5 text-sm">
              <DescriptionList
                size="sm"
                items={[
                  { term: "Order", value: id, copy: id },
                  {
                    term: "Total",
                    value: <span suppressHydrationWarning>{euros.format(total)}</span>,
                  },
                  {
                    term: "Goes to",
                    value: (
                      <>
                        {street}
                        <br />
                        {town}
                      </>
                    ),
                  },
                ]}
              />
              <ul className="flex flex-col gap-1.5 border-border border-t pt-4">
                {lines.map(([what, count]) => (
                  <li key={what} className="flex justify-between gap-4">
                    {what}
                    <span className="text-muted-foreground tabular-nums">× {count}</span>
                  </li>
                ))}
              </ul>
            </RecordPanelBody>
          )}
        </RecordPanel>
      </div>
    </div>
  );
}
