import {
  BarChart,
  Button,
  LockedContent,
  LockedContentActions,
  LockedContentDescription,
  LockedContentMessage,
  LockedContentTitle,
} from "glowyx-ui";

/** Made up. The real numbers aren't sent to somebody who may not see them. */
const sample = [
  { month: "Jan", visits: 40 },
  { month: "Feb", visits: 65 },
  { month: "Mar", visits: 52 },
  { month: "Apr", visits: 80 },
  { month: "May", visits: 71 },
  { month: "Jun", visits: 95 },
];

export default function LockedContentReport() {
  return (
    <LockedContent
      variant="veil"
      className="w-full max-w-xl"
      message={
        <LockedContentMessage>
          <LockedContentTitle>See where visitors come from</LockedContentTitle>
          <LockedContentDescription>
            Reports are part of the Team plan. This one shows sample numbers.
          </LockedContentDescription>
          <LockedContentActions>
            <Button>Compare plans</Button>
          </LockedContentActions>
        </LockedContentMessage>
      }
    >
      <BarChart
        data={sample}
        index="month"
        series={[{ key: "visits", label: "Visits" }]}
        label="Sample of visits by month"
        locale="en-US"
      />
    </LockedContent>
  );
}
