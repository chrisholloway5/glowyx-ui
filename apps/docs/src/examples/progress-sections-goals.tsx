import { ProgressMarker, ProgressSection, ProgressSections } from "glowyx-ui";

export default function ProgressSectionsGoals() {
  return (
    <ProgressSections
      label="Donations for the new roof"
      max={30_000}
      legend="below"
      format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      className="max-w-md"
    >
      <ProgressSection value={14_200} label="Received" tone="brand" />
      <ProgressSection value={3_600} label="Promised" tone="info" />
      <ProgressMarker value={12_000} label="Work can begin" />
      <ProgressMarker value={24_000} label="Whole roof" />
    </ProgressSections>
  );
}
