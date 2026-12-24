import {
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import { ReceiptText } from "lucide-react";

const columns = ["Invoice", "Customer", "Due", "Amount"];

export default function EmptyStateInATable() {
  return (
    <Table aria-label="Invoices">
      <TableHeader>
        <TableRow>
          {columns.map((column) => (
            <TableHead key={column}>{column}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell colSpan={columns.length}>
            <EmptyState>
              <EmptyStateMedia>
                <ReceiptText />
              </EmptyStateMedia>
              <EmptyStateTitle>No invoices this month</EmptyStateTitle>
              <EmptyStateDescription>
                An invoice shows up here as soon as you send it.
              </EmptyStateDescription>
              <EmptyStateActions>
                <Button size="sm">New invoice</Button>
              </EmptyStateActions>
            </EmptyState>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}
