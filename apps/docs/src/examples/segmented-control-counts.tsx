import { Badge, SegmentedControl, SegmentedControlItem } from "glowyx-ui";

const tickets = [
  { value: "open", label: "Open", count: 12 },
  { value: "waiting", label: "Waiting", count: 3 },
  { value: "solved", label: "Solved", count: 248 },
];

export default function SegmentedControlCounts() {
  return (
    <SegmentedControl aria-label="Tickets" defaultValue="open" variant="line">
      {tickets.map(({ value, label, count }) => (
        <SegmentedControlItem key={value} value={value}>
          {label} <Badge variant="secondary">{count}</Badge>
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}
