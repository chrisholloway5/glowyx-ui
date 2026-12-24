import {
  Button,
  InlineMessage,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";

export default function InlineMessageInATable() {
  return (
    <Table aria-label="Imports" className="max-w-xl">
      <TableHeader>
        <TableRow>
          <TableHead>File</TableHead>
          <TableHead>Result</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>customers.csv</TableCell>
          <TableCell>
            <InlineMessage tone="success">1,204 rows imported</InlineMessage>
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell>orders.csv</TableCell>
          <TableCell>
            <InlineMessage tone="error">
              Row 18 has no date.{" "}
              <Button variant="link" aria-label="Try again with orders.csv">
                Try again
              </Button>
            </InlineMessage>
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell>products.csv</TableCell>
          <TableCell>
            <InlineMessage tone="loading">Checking the file</InlineMessage>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}
