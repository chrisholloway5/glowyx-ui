import { RankingList } from "glowyx-ui";

const talks = [
  { value: "garden", label: "A garden on the roof", description: "Workshop, 60 minutes" },
  { value: "bread", label: "Bread from your own oven", description: "Workshop, 90 minutes" },
  { value: "birds", label: "Birds in the city", description: "Walk, 45 minutes" },
  { value: "bees", label: "Keeping bees", description: "Talk, 30 minutes" },
  { value: "bikes", label: "Mend your bicycle", description: "Workshop, 60 minutes" },
  { value: "film", label: "Films without a budget", description: "Talk, 45 minutes" },
  { value: "stars", label: "Finding the stars", description: "Walk, 60 minutes" },
  { value: "letters", label: "Drawing letters", description: "Workshop, 90 minutes" },
];

export default function RankingListTop() {
  return (
    <RankingList
      aria-label="The talks you would like most"
      className="max-w-md"
      items={talks}
      max={3}
      defaultValue={["bees", "stars"]}
    />
  );
}
