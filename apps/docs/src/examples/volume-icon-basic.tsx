import { VolumeIcon } from "glowyx-ui";

const levels = [
  { name: "Silent", props: { level: 0 } },
  { name: "Low", props: { level: 0.3 } },
  { name: "High", props: { level: 1 } },
  { name: "Muted", props: { level: 1, muted: true } },
];

export default function VolumeIconBasic() {
  return (
    <ul className="flex gap-8 text-sm">
      {levels.map(({ name, props }) => (
        <li key={name} className="flex flex-col items-center gap-2">
          <VolumeIcon size={32} {...props} />
          {name}
        </li>
      ))}
    </ul>
  );
}
