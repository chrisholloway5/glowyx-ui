import { ChangedBar, ChangedPart, ChangedSinceVisit } from "glowyx-ui";

// Changed before the last visit: nothing is marked, and the bar says since when.
export default function ChangedSinceVisitDaysAgo() {
  return (
    <ChangedSinceVisit lastVisit="2026-05-07T09:00:00Z" className="w-full max-w-md ps-2">
      <ChangedBar />
      <ChangedPart id="delivery" label="Delivery" changedAt="2026-05-01T08:00:00Z" by="Ana Silva">
        <p className="m-0">Collection from the Leith depot.</p>
      </ChangedPart>
    </ChangedSinceVisit>
  );
}
