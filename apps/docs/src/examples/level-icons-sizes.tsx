import { BatteryLevelIcon, SignalLevelIcon, WifiLevelIcon } from "glowyx-ui";

const looks = [
  { name: "Small, light", size: "sm", weight: "light" },
  { name: "Medium, regular", size: "md", weight: "regular" },
  { name: "Large, bold", size: "lg", weight: "bold" },
  { name: "32 px, regular", size: 32, weight: "regular" },
] as const;

export default function LevelIconsSizes() {
  return (
    <ul className="grid gap-4 text-sm">
      {looks.map(({ name, size, weight }) => (
        <li key={name} className="flex items-center gap-2 sm:gap-4">
          <span className="w-28">{name}</span>
          <BatteryLevelIcon level={0.7} size={size} weight={weight} />
          <WifiLevelIcon level={0.6} size={size} weight={weight} />
          <SignalLevelIcon level={0.7} size={size} weight={weight} />
        </li>
      ))}
    </ul>
  );
}
