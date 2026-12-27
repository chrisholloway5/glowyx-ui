import { PendingValue } from "glowyx-ui";

export default function PendingValueBasic() {
  return (
    <p>
      Monthly fee:{" "}
      <PendingValue
        value="€1,200"
        pending="€1,350"
        by="Ben Okoro"
        since="2026-05-02T09:12:00Z"
        reason="New contract"
        from="2026-06-01"
        locale="en-US"
      />
    </p>
  );
}
