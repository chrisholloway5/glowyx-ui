import { ChangedBar, ChangedPart, ChangedSinceVisit } from "glowyx-ui";

export function Long() {
  return (
    <div style={{ padding: 24 }}>
      <ChangedSinceVisit lastVisit="2026-04-28T09:00:00Z">
        <ChangedBar sticky />
        <div style={{ height: 900 }}>Order 4211</div>
        <ChangedPart id="address" label="Address" changedAt="2026-05-03T10:00:00Z">
          14 Quay Street
        </ChangedPart>
        <div style={{ height: 900 }} />
      </ChangedSinceVisit>
    </div>
  );
}
