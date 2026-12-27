import { IconText } from "glowyx-ui";
import { CircleCheckIcon, CircleXIcon } from "lucide-react";

const rooms = [
  { name: "Reading room", stepFree: true },
  { name: "Print workshop", stepFree: true },
  { name: "Roof terrace", stepFree: false },
];

export default function IconTextWithMeaning() {
  return (
    <div className="grid gap-2 text-sm">
      <p className="font-medium">Step-free access</p>
      <ul className="grid gap-1.5">
        {rooms.map(({ name, stepFree }) => (
          <IconText
            key={name}
            render={<li />}
            icon={stepFree ? <CircleCheckIcon /> : <CircleXIcon />}
            iconTone={stepFree ? "success" : "muted"}
            iconLabel={stepFree ? "Yes:" : "No:"}
          >
            {name}
          </IconText>
        ))}
      </ul>
    </div>
  );
}
