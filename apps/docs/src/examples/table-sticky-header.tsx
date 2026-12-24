import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";

const places = ["Reading room", "Children's corner", "Archive", "Workshop", "Music room"];

// In your app these come from your data.
const loans = Array.from({ length: 200 }, (_, i) => ({
  id: `L-${2400 - i}`,
  place: places[(i * 3) % places.length],
  days: ((i * 7) % 28) + 1,
}));

export default function TableStickyHeader() {
  return (
    <Table stickyHeader maxHeight={400} surface="card">
      <TableCaption>The last 200 loans</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Loan</TableHead>
          <TableHead>Taken from</TableHead>
          <TableHead numeric>Days</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loans.map(({ id, place, days }) => (
          <TableRow key={id}>
            <TableHead scope="row" className="font-normal text-foreground">
              {id}
            </TableHead>
            <TableCell>{place}</TableCell>
            <TableCell numeric>{days}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
