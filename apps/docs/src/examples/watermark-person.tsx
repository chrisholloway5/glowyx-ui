import { Card, CardContent, CardHeader, CardTitle, Watermark } from "glowyx-ui";

const figures = [
  { name: "Orders", value: "4,218" },
  { name: "Returned", value: "163" },
  { name: "Average order", value: "€57.40" },
  { name: "New customers", value: "1,094" },
];

export default function WatermarkPerson() {
  return (
    <Watermark
      text={["mira.holt@northpier.example", "24 December 2026"]}
      size="sm"
      gap="sm"
      strength={0.06}
      className="w-full max-w-md"
    >
      <Card>
        <CardHeader>
          <CardTitle>Autumn figures</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-3 text-sm">
            {figures.map(({ name, value }) => (
              <div key={name} className="contents">
                <dt className="text-muted-foreground">{name}</dt>
                <dd className="text-end font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </Watermark>
  );
}
