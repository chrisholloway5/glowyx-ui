import { List, ListItem } from "glowyx-ui";

const steps = [
  "Turn off the water under the sink.",
  "Open the tap, so that the pipe runs empty.",
  "Put a bucket under the trap.",
  "Unscrew both rings of the trap by hand.",
  "Rinse the trap in another sink.",
  "Look for cracks in the rubber seals.",
  "Clean the end of the pipe with an old toothbrush.",
  "Put the seals back, the thin side towards the ring.",
  "Screw the trap on again, by hand only.",
  "Turn on the water and let it run for a minute, while you feel around both rings for drops.",
  "Take the bucket away.",
];

export default function ListSteps() {
  return (
    <List marker="number" tone="primary" className="max-w-md">
      {steps.map((step) => (
        <ListItem key={step}>{step}</ListItem>
      ))}
    </List>
  );
}
