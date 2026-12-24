import { JourneyMap } from "glowyx-ui";

const stages = [
  { id: "dream", label: "Dream", detail: "Weeks before" },
  { id: "compare", label: "Compare", detail: "Two evenings" },
  { id: "book", label: "Book", detail: "20 minutes" },
  { id: "travel", label: "Travel", detail: "One day" },
];

const lanes = [
  {
    id: "does",
    label: "Does",
    cells: {
      dream: "Saves photos of islands and asks friends where they went",
      compare: ["Opens nine tabs", "Writes prices into a table"],
      book: "Fills in the names of all four travellers",
      travel: "Shows the booking at the ferry",
    },
  },
  {
    id: "thinks",
    label: "Thinks",
    cells: {
      dream: "Somewhere warm, and not too far.",
      compare: "Is breakfast in this price, or not?",
      book: "I hope I can still change the date.",
      travel: "That was easier than last year.",
    },
  },
];

const mood = {
  points: [
    { stage: "dream", value: 2 },
    { stage: "compare", value: -1, note: "Prices change from tab to tab" },
    { stage: "book", value: -2, note: "The form was lost after a wrong date" },
    { stage: "travel", value: 1 },
  ],
};

export default function JourneyMapBasic() {
  return (
    <JourneyMap
      stages={stages}
      lanes={lanes}
      mood={mood}
      headTitle="Ines, with two children"
      label="Booking a family trip"
      className="w-full"
    />
  );
}
