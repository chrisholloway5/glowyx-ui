import {
  AddressDisplay,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";

const orders = [
  {
    id: "4471",
    address: { line1: "4 Quayside Row", postalCode: "BS1 4ST", city: "Bristol", country: "GB" },
  },
  {
    id: "4470",
    address: { line1: "18 rue des Tanneurs", postalCode: "37000", city: "Tours", country: "FR" },
  },
  { id: "4469", address: null },
];

export default function AddressDisplayInline() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Order</TableHead>
          <TableHead>Deliver to</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map(({ id, address }) => (
          <TableRow key={id}>
            <TableCell className="tabular-nums">{id}</TableCell>
            <TableCell className="whitespace-normal">
              <AddressDisplay
                layout="inline"
                size="sm"
                from="GB"
                locale="en"
                address={address}
                emptyLabel="Collected in the shop"
                copyable
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
