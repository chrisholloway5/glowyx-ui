import {
  StockStatus,
  type StockStatusProps,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";

const sizes = ["S", "M", "L", "XL"];

const jackets: { colour: string; stock: Pick<StockStatusProps, "count" | "status">[] }[] = [
  { colour: "Moss", stock: [{ count: 18 }, { count: 24 }, { count: 2 }, { count: 0 }] },
  { colour: "Slate", stock: [{ count: 7 }, { count: 4 }, { count: 31 }, { count: 12 }] },
  {
    colour: "Rust",
    stock: [{ count: 0 }, { status: "back-order" }, { status: "back-order" }, { count: 0 }],
  },
];

export default function StockStatusInATable() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Table>
        <TableCaption>Rain jackets in the shop</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Colour</TableHead>
            {sizes.map((size) => (
              <TableHead key={size}>{size}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {jackets.map(({ colour, stock }) => (
            <TableRow key={colour}>
              <TableHead scope="row">{colour}</TableHead>
              {stock.map((one, index) => (
                <TableCell key={sizes[index]}>
                  <StockStatus variant="dot" {...one} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {/* A finger can't ask a dot for its words, so they stand below. */}
      <ul
        aria-hidden="true"
        className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground text-xs"
      >
        {(["in-stock", "low", "back-order", "out-of-stock"] as const).map((status) => (
          <li key={status} className="flex items-center gap-1.5">
            <StockStatus variant="dot" size="sm" status={status} />
            {
              {
                "in-stock": "In stock",
                low: "Few left",
                "back-order": "To order",
                "out-of-stock": "Gone",
              }[status]
            }
          </li>
        ))}
      </ul>
    </div>
  );
}
