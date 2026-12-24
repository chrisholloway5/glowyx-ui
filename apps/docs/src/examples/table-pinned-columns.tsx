import {
  Button,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Truncate,
} from "glowyx-ui";
import { PencilIcon } from "lucide-react";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const budgets = [
  { name: "Heating and hot water", start: 940 },
  { name: "Repairs", start: 310 },
  { name: "Insurance for the building and the garden", start: 275 },
  { name: "Cleaning", start: 420 },
];

export default function TablePinnedColumns() {
  return (
    <Table surface="card">
      <TableCaption>Costs of the house, in euros</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead pin="start">Cost</TableHead>
          {months.map((month) => (
            <TableHead key={month} numeric>
              {month}
            </TableHead>
          ))}
          <TableHead pin="end">
            <span className="sr-only">Edit</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {budgets.map(({ name, start }) => (
          <TableRow key={name}>
            <TableHead
              scope="row"
              pin="start"
              truncate
              className="max-w-32 text-foreground sm:max-w-44"
            >
              <Truncate>{name}</Truncate>
            </TableHead>
            {months.map((month, i) => (
              <TableCell key={month} numeric className="min-w-20">
                {start + ((i * 37) % 90)}
              </TableCell>
            ))}
            <TableCell pin="end" className="py-1">
              <Button variant="ghost" size="icon" aria-label={`Edit ${name}`}>
                <PencilIcon />
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
