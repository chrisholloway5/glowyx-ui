import {
  GeneratedLabel,
  GeneratedLabelContent,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";

const letters = [
  { id: "L-311", from: "Harbour Bakery", topic: "Late delivery" },
  { id: "L-312", from: "Ines Duarte", topic: "Change of address" },
  { id: "L-313", from: "Northside Clinic", topic: "Invoice" },
  { id: "L-314", from: "Tom Okafor", topic: "Praise" },
];

export default function GeneratedLabelInATable() {
  return (
    <Table aria-label="Letters of this morning" className="w-full max-w-xl">
      <TableHeader>
        <TableRow>
          <TableHead>Letter</TableHead>
          <TableHead>From</TableHead>
          <TableHead>
            <span className="inline-flex items-center gap-2">
              Topic
              {/* Once for the column, and not in every cell. */}
              <GeneratedLabel size="xs">
                <GeneratedLabelContent>
                  <p>The topic is a guess from the first page of each letter.</p>
                </GeneratedLabelContent>
              </GeneratedLabel>
            </span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {letters.map(({ id, from, topic }) => (
          <TableRow key={id}>
            <TableCell>{id}</TableCell>
            <TableCell>{from}</TableCell>
            <TableCell>{topic}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
