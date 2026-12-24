import { RankingList } from "glowyx-ui";
import { Bus, Car, Footprints, TrainFront } from "lucide-react";

const ways = [
  { value: "train", label: "Train", media: <TrainFront /> },
  { value: "bus", label: "Bus", media: <Bus /> },
  { value: "car", label: "Car", media: <Car /> },
  { value: "foot", label: "On foot", media: <Footprints /> },
];

export default function RankingListButtons() {
  return (
    <RankingList
      aria-label="How you get to work, the most frequent first"
      className="max-w-sm"
      controls="buttons"
      items={ways}
      defaultValue={["train", "foot", "bus", "car"]}
    />
  );
}
