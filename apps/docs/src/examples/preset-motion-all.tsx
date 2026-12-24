import { Label, Switch } from "glowyx-ui";

const tempers = ["motion-none", "motion-calm", "motion-normal", "motion-quick", "motion-springy"];

export default function PresetMotionAll() {
  return (
    <ul className="flex w-full max-w-xs flex-col gap-4">
      {tempers.map((name) => (
        <li key={name} className={name}>
          <Label className="flex items-center justify-between gap-6">
            <span className="font-mono text-xs">{name}</span>
            <Switch />
          </Label>
        </li>
      ))}
    </ul>
  );
}
