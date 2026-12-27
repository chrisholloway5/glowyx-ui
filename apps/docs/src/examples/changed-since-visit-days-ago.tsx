import { ChangedBar, ChangedPart, ChangedSinceVisit } from "glowyx-ui";

// Open the page again and nothing is new: this visit was kept on the device.
export default function ChangedSinceVisitDaysAgo() {
  return (
    <ChangedSinceVisit rememberKey="example-order" className="w-full max-w-md ps-2">
      <ChangedBar />
      <ChangedPart id="delivery" label="Delivery" changedAt="2026-12-01T08:00:00Z" by="Ana Silva">
        <p className="m-0">Collection from the Leith depot.</p>
      </ChangedPart>
    </ChangedSinceVisit>
  );
}
