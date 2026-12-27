import { Button, ChangeReasonDialog } from "glowyx-ui";

export default function ChangeReasonOwnWords() {
  return (
    <ChangeReasonDialog
      title="Why is the delivery date later?"
      changes={[{ label: "Delivery", before: "12 May", after: "26 May" }]}
      minLength={10}
      lastReason={{ text: "The carrier moved the date." }}
    >
      <Button variant="outline">Move delivery</Button>
    </ChangeReasonDialog>
  );
}
