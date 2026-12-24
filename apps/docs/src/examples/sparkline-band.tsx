import { Sparkline } from "glowyx-ui";

const temperatures = [
  4.1, 4.3, 4, 3.8, 4.2, 4.6, 4.4, 4.1, 5, 6.2, 7.1, 6.4, 5.1, 4.5, 4.2, 4, 3.9, 4.3,
];

export default function SparklineBand() {
  return (
    <p className="flex flex-wrap items-center gap-3">
      <span className="font-medium">Cold store 2</span>
      <Sparkline
        size="lg"
        mark="extremes"
        band={{ from: 3, to: 5 }}
        data={temperatures}
        label="Temperature today, once above the normal 3 to 5 degrees"
      />
      <span className="text-muted-foreground text-sm">4.3 °C, 3 to 5 °C is normal</span>
    </p>
  );
}
