import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  ThemeScope,
} from "glowyx-ui";

const orders = [
  { id: "1042", name: "Ana Silva", total: "£48.00" },
  { id: "1043", name: "Ben Okafor", total: "£12.50" },
  { id: "1044", name: "Chloe Martin", total: "£96.20" },
  { id: "1045", name: "David Kim", total: "£7.90" },
];

export default function ThemeScopeDense() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <p className="font-semibold text-lg">Orders of today</p>
        <Button>New order</Button>
      </div>

      <ThemeScope density="compact">
        <Table aria-label="Orders of today">
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead className="text-end">Total</TableHead>
              <TableHead>
                <span className="sr-only">What you can do</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map(({ id, name, total }) => (
              <TableRow key={id}>
                <TableCell>{id}</TableCell>
                <TableCell>{name}</TableCell>
                <TableCell className="text-end tabular-nums">{total}</TableCell>
                <TableCell className="text-end">
                  <Button variant="ghost" size="sm" aria-label={`Open order ${id}`}>
                    Open
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ThemeScope>
    </div>
  );
}
