import { ProgressSection, ProgressSections } from "glowyx-ui";

const hours = [
  { what: "Meetings", spent: 14 },
  { what: "Design", spent: 11 },
  { what: "Support", spent: 9 },
  { what: "Travel", spent: 4 },
  { what: "Mail", spent: 2 },
];

export default function ProgressSectionsInside() {
  return (
    <ProgressSections
      label="Last week, 40 hours"
      max={40}
      size="lg"
      legend="below"
      format={{ style: "unit", unit: "hour" }}
      className="max-w-md"
    >
      {hours.map(({ what, spent }) => (
        <ProgressSection key={what} value={spent} label={what}>
          {what}
        </ProgressSection>
      ))}
    </ProgressSections>
  );
}
