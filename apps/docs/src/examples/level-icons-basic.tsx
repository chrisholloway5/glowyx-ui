import { BatteryLevelIcon, SignalLevelIcon, WifiLevelIcon } from "glowyx-ui";

const levels = [
  { level: null, name: "Unknown" },
  { level: 0, name: "Empty" },
  { level: 0.15, name: "15%" },
  { level: 0.5, name: "50%" },
  { level: 1, name: "Full" },
];

export default function LevelIconsBasic() {
  return (
    <ul className="grid w-full max-w-lg grid-cols-3 gap-x-2 gap-y-8 text-sm sm:grid-cols-5">
      {levels.map(({ level, name }) => (
        <li key={name} className="flex flex-col items-center gap-3">
          <BatteryLevelIcon level={level} size={32} />
          <WifiLevelIcon level={level} size={32} />
          <SignalLevelIcon level={level} size={32} />
          {name}
        </li>
      ))}
    </ul>
  );
}
