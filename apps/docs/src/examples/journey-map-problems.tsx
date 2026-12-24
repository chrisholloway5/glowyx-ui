import { JourneyMap, type JourneyMapLane } from "glowyx-ui";

const stages = [
  { id: "arrive", label: "Arrive" },
  { id: "wait", label: "Wait" },
  { id: "see", label: "See the doctor" },
  { id: "leave", label: "Leave" },
];

const lanes: JourneyMapLane[] = [
  {
    id: "does",
    label: "Does",
    cells: {
      arrive: "Looks for the right door and gives a name at the desk",
      wait: "Reads, and looks up at each name that is called",
      see: "Tells the same story a second time",
      leave: "Takes a new date and a letter for the pharmacy",
    },
  },
  {
    id: "problems",
    label: "Problems",
    tone: "error",
    cells: {
      arrive: "Two entrances have the same sign",
      wait: ["Nobody says how long it takes", "The names are hard to hear"],
    },
  },
  {
    id: "works",
    label: "Works well",
    tone: "success",
    cells: { see: "The doctor has read the letter", leave: "The new date comes as a message" },
  },
  {
    id: "ideas",
    label: "Ideas",
    cells: {
      arrive: "A line on the floor from each door",
      wait: "A screen with numbers and minutes",
    },
  },
];

const mood = {
  after: "does",
  points: [
    { stage: "arrive", value: -1 },
    { stage: "wait", value: 0 },
    { stage: "wait", value: -2, note: "After 40 minutes" },
    { stage: "see", value: 1, note: "Taken seriously" },
    { stage: "leave", value: 2 },
  ],
};

export default function JourneyMapProblems() {
  return (
    <JourneyMap
      stages={stages}
      lanes={lanes}
      mood={mood}
      label="A visit to the practice"
      showLabel
      className="w-full"
    />
  );
}
