import { ChangedBar, ChangedPart, ChangedSinceVisit } from "glowyx-ui";

export default function ChangedSinceVisitBasic() {
  return (
    <ChangedSinceVisit
      lastVisit="2026-04-28T09:00:00Z"
      now="2026-05-10T12:00:00Z"
      className="w-full max-w-md ps-2"
    >
      <ChangedBar />
      <ChangedPart id="address" label="Address" changedAt="2026-05-03T10:00:00Z" by="Ana Silva">
        <p className="m-0">14 Quay Street, Leith</p>
      </ChangedPart>
      <ChangedPart id="contact" label="Contact" changedAt="2026-04-02T10:00:00Z">
        <p className="m-0">ben.okafor@example.com</p>
      </ChangedPart>
      <ChangedPart id="price" label="Price" changedAt="2026-05-06T10:00:00Z">
        <p className="m-0">£45.00 a month</p>
      </ChangedPart>
    </ChangedSinceVisit>
  );
}
