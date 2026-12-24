import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";

const stations = [
  { name: "Harbour", low: "3.1", high: "8.4", rain: "12.0", wind: "31" },
  { name: "Old Mill", low: "1.8", high: "7.9", rain: "9.4", wind: "22" },
  { name: "Ridge", low: "-2.6", high: "3.0", rain: "17.2", wind: "58" },
  { name: "Airfield", low: "0.4", high: "7.1", rain: "8.8", wind: "40" },
  { name: "Lakeside", low: "2.0", high: "7.5", rain: "10.1", wind: "19" },
];

export default function TableDense() {
  return (
    <Table size="sm" lines="grid" stripes surface="card">
      <TableCaption>Weather on Monday</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Station</TableHead>
          <TableHead numeric>Low, °C</TableHead>
          <TableHead numeric>High, °C</TableHead>
          <TableHead numeric>Rain, mm</TableHead>
          <TableHead numeric>Wind, km/h</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {stations.map(({ name, low, high, rain, wind }) => (
          <TableRow key={name}>
            <TableHead scope="row" className="text-foreground">
              {name}
            </TableHead>
            <TableCell numeric>{low}</TableCell>
            <TableCell numeric>{high}</TableCell>
            <TableCell numeric>{rain}</TableCell>
            <TableCell numeric>{wind}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
