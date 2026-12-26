import {
  BarChart,
  Button,
  Card,
  Stat,
  StatChange,
  StatGroup,
  StatLabel,
  StatValue,
} from "glowyx-ui";
import { AppWindow } from "./parts.tsx";

/** One season. The sums above the chart come from here. */
const evenings = [
  { name: "Quiz", guests: 96, hours: 41, costs: 640 },
  { name: "Choir", guests: 148, hours: 58, costs: 980 },
  { name: "Film", guests: 71, hours: 22, costs: 310 },
  { name: "Jazz", guests: 187, hours: 63, costs: 1420 },
  { name: "Poetry", guests: 54, hours: 18, costs: 190 },
  { name: "Book fair", guests: 231, hours: 104, costs: 2350 },
  { name: "Dance", guests: 125, hours: 46, costs: 830 },
];
const sum = (key: "guests" | "hours" | "costs") =>
  evenings.reduce((all, evening) => all + evening[key], 0);

export function Report({ narrow }: { narrow: boolean }) {
  const chart = (
    <BarChart
      data={narrow ? evenings.slice(1, 6) : evenings}
      index="name"
      series={[{ key: "guests", label: "Guests", color: "var(--primary)" }]}
      highlight="Book fair"
      label="Guests of each evening"
      locale="en-US"
      className="h-full w-full"
    />
  );
  return (
    <AppWindow
      page="Reports"
      title={narrow ? "Guests" : "The season in numbers"}
      about={narrow ? "The book fair filled the house" : "Seven evenings, October to May"}
      aside={
        <Button size="sm" variant="outline">
          {narrow ? "Season" : "One page to send"}
        </Button>
      }
      narrow={narrow}
      className="flex flex-col gap-4 pb-5"
    >
      {!narrow && (
        <Card className="overflow-hidden py-0">
          <StatGroup label="The season" columns={3} lines>
            <Stat>
              <StatLabel>Guests</StatLabel>
              <StatValue value={sum("guests")} locale="en-US" />
              <StatChange value={0.12} from="from 2025" locale="en-US" />
            </Stat>
            <Stat>
              <StatLabel>Hours</StatLabel>
              <StatValue value={sum("hours")} locale="en-US" />
              <StatChange value={-0.08} good="down" from="from 2025" locale="en-US" />
            </Stat>
            <Stat>
              <StatLabel>Costs</StatLabel>
              <StatValue
                value={sum("costs")}
                format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
                locale="en-US"
              />
              <StatChange value={0.03} good="down" from="from 2025" locale="en-US" />
            </Stat>
          </StatGroup>
        </Card>
      )}
      <div className="min-h-0 flex-1">{chart}</div>
    </AppWindow>
  );
}
