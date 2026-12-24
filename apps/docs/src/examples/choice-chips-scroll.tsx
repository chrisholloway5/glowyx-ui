import { ChoiceChip, ChoiceChips } from "glowyx-ui";

const rooms = [
  "All rooms",
  "Kitchen",
  "Living room",
  "Bedroom",
  "Bathroom",
  "Hall",
  "Office",
  "Garden",
];

export default function ChoiceChipsScroll() {
  return (
    <ChoiceChips
      aria-label="Room"
      overflow="scroll"
      variant="solid"
      defaultValue="Bathroom"
      className="max-w-xs"
    >
      {rooms.map((room) => (
        <ChoiceChip key={room} value={room}>
          {room}
        </ChoiceChip>
      ))}
    </ChoiceChips>
  );
}
