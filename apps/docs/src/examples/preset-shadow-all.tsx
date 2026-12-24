import { Button, Card, CardContent, CardHeader, CardTitle } from "glowyx-ui";

const depths = [
  "depth-flat",
  "depth-line",
  "depth-quiet",
  "depth-soft",
  "depth-deep",
  "depth-hard",
];

export default function PresetShadowAll() {
  return (
    <div className="grid w-full gap-8 sm:grid-cols-2 lg:grid-cols-3">
      {depths.map((name) => (
        <div key={name} className={name}>
          <Card>
            <CardHeader>
              <CardTitle className="font-mono text-sm">{name}</CardTitle>
            </CardHeader>
            <CardContent>
              <Button size="sm">Choose it</Button>
            </CardContent>
          </Card>
        </div>
      ))}
    </div>
  );
}
