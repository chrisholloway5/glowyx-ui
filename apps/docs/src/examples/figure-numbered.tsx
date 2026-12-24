import {
  BarChart,
  Figure,
  FigureCaption,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";

const seasons = [
  { season: "Spring", rain: 188, days: 41 },
  { season: "Summer", rain: 142, days: 29 },
  { season: "Autumn", rain: 276, days: 47 },
  { season: "Winter", rain: 231, days: 52 },
];

export default function FigureNumbered() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-12">
      {/* A table has its caption above it, so that people know what they are about to read. */}
      <Figure>
        <FigureCaption number="Table 1">Rain at Ostrand by season, mean of 30 years</FigureCaption>
        <Table aria-label="Rain by season">
          <TableHeader>
            <TableRow>
              <TableHead>Season</TableHead>
              <TableHead className="text-end">Rain, mm</TableHead>
              <TableHead className="text-end">Days with rain</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {seasons.map(({ season, rain, days }) => (
              <TableRow key={season}>
                <TableCell>{season}</TableCell>
                <TableCell className="text-end tabular-nums">{rain}</TableCell>
                <TableCell className="text-end tabular-nums">{days}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Figure>
      <Figure>
        <BarChart
          label="Rain by season, in millimetres"
          data={seasons}
          index="season"
          series={[{ key: "rain", label: "Rain" }]}
          locale="en-US"
          className="h-56"
        />
        <FigureCaption number="Figure 1">
          Autumn brings the most rain, although winter has more wet days.
        </FigureCaption>
      </Figure>
    </div>
  );
}
