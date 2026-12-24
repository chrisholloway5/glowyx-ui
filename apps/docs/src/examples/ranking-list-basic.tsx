import { RankingList } from "glowyx-ui";

const wishes = [
  { value: "price", label: "A fair price" },
  { value: "speed", label: "Quick delivery" },
  { value: "repair", label: "Easy to repair" },
  { value: "origin", label: "Made nearby" },
  { value: "looks", label: "Good looks" },
];

export default function RankingListBasic() {
  return (
    <div className="w-full max-w-sm space-y-2">
      <p id="wishes" className="font-medium text-sm">
        What matters most when you buy a bicycle?
      </p>
      <RankingList aria-labelledby="wishes" items={wishes} />
    </div>
  );
}
