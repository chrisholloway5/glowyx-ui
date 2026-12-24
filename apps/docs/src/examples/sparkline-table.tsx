import { Sparkline } from "glowyx-ui";

const products = [
  { name: "Notebook", sold: 96, weeks: [62, 64, 70, 68, 75, 81, 88, 96] },
  { name: "Pencil case", sold: 41, weeks: [38, 41, 40, 37, 39, 42, 40, 41] },
  { name: "Backpack", sold: 18, weeks: [44, 39, 36, 30, 27, 25, 21, 18] },
];

export default function SparklineTable() {
  return (
    <table className="w-full max-w-sm text-sm">
      <thead className="text-muted-foreground">
        <tr className="border-b border-border">
          <th className="py-2 text-start font-medium">Product</th>
          <th className="py-2 text-start font-medium">Eight weeks</th>
          <th className="py-2 text-end font-medium">Sold</th>
        </tr>
      </thead>
      <tbody>
        {products.map(({ name, sold, weeks }) => (
          <tr key={name} className="border-b border-border">
            <th scope="row" className="py-2 text-start font-normal">
              {name}
            </th>
            <td className="py-2">
              <Sparkline data={weeks} min={0} max={100} summary />
            </td>
            <td className="py-2 text-end tabular-nums">{sold}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
