import {
  ActionsCell,
  BarCell,
  CopyCell,
  type DataColumn,
  DataTable,
  DateCell,
  MenuItem,
  NumberCell,
  PersonCell,
  ProgressCell,
  Table,
  TableBody,
  TableCell,
  TableRow,
  TagsCell,
  TextCell,
  TrendCell,
  useDataTable,
} from "glowyx-ui";
import { useState } from "react";

interface Row {
  id: string;
  name: string;
  amount: number | null;
  share: number;
  tags: string[];
  note: string;
}
const note =
  "The key is with the neighbour, who is at home after five on every day of the week but Thursday.";
const rows: Row[] = [
  { id: "ord_7Qm2XbT9aLkR4c", name: "Ada Brandt", amount: 1240, share: 1, tags: ["Frost"], note },
  { id: "ord_1Hd8PwC3nVyE6s", name: "Lin", amount: 620, share: 0.5, tags: [], note: "Short" },
  {
    id: "ord_5Zk4RjU7gMoB2x",
    name: "Tom",
    amount: null,
    share: 0,
    tags: ["Wind", "Repairs", "Search"],
    note,
  },
];

/** The cells in the table that they are for. The first ones say what was done with a row. */
export function InTable() {
  const [done, setDone] = useState("");
  const columns: DataColumn<Row>[] = [
    { id: "name", header: "Name", rowHeader: true, cell: ({ name }) => <PersonCell name={name} /> },
    { id: "id", header: "Number", cell: ({ id }) => <CopyCell value={id} short /> },
    {
      id: "amount",
      header: "Amount",
      align: "end",
      cell: ({ amount }) => (
        <NumberCell value={amount} format={{ style: "currency", currency: "EUR" }} />
      ),
    },
    { id: "bar", header: "Bar", cell: ({ amount }) => <BarCell value={amount} max={1240} /> },
    { id: "share", header: "Share", cell: ({ share }) => <ProgressCell value={share} /> },
    { id: "tags", header: "Tags", cell: ({ tags }) => <TagsCell tags={tags} max={1} /> },
    {
      id: "note",
      header: "Note",
      width: 160,
      cell: ({ note: text }) => <TextCell lines={2}>{text}</TextCell>,
    },
    {
      id: "do",
      header: "Actions",
      cell: ({ name }) => (
        <ActionsCell label={name}>
          <MenuItem onClick={() => setDone(`opened ${name}`)}>Open</MenuItem>
        </ActionsCell>
      ),
    },
  ];
  const table = useDataTable({ rows, columns, getRowId: ({ id }) => id });
  return (
    <>
      <DataTable
        table={table}
        label="Orders"
        onRowAction={({ name }) => setDone(`pressed ${name}`)}
      />
      <output id="done">{done}</output>
    </>
  );
}

/** Five tints, in ordinary text and in muted text, each on its row. */
export function Tints() {
  return (
    <Table aria-label="Tints">
      <TableBody>
        {[false, true].map((muted) => (
          <TableRow key={String(muted)}>
            {[0, 25, 50, 75, 100].map((value) => (
              <TableCell key={value} numeric>
                <NumberCell value={value} scale={{ min: 0, max: 100 }} muted={muted} />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** What a server writes in its own language and time zone, and a browser in another. */
export function Elsewhere() {
  return (
    <div>
      <p id="day">
        <DateCell value="2026-03-29" />
      </p>
      <p id="moment">
        <DateCell value="2026-03-29T23:30:00Z" />
      </p>
      <p id="number">
        <NumberCell value={-1234567.5} format={{ style: "currency", currency: "EUR" }} />
      </p>
      <p id="trend">
        <TrendCell values={[4, 3, 2, 1]} />
      </p>
    </div>
  );
}
