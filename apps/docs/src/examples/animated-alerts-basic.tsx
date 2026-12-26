import {
  AnimatedBanIcon,
  AnimatedCircleCheckIcon,
  AnimatedCircleXIcon,
  AnimatedFlameIcon,
  AnimatedInfoIcon,
  AnimatedQuestionIcon,
  AnimatedSirenIcon,
  AnimatedWarningIcon,
} from "glowyx-ui";

const icons = [
  { name: "Info", Icon: AnimatedInfoIcon },
  { name: "Warning", Icon: AnimatedWarningIcon },
  { name: "Done", Icon: AnimatedCircleCheckIcon },
  { name: "Failed", Icon: AnimatedCircleXIcon },
  { name: "Question", Icon: AnimatedQuestionIcon },
  { name: "Not allowed", Icon: AnimatedBanIcon },
  { name: "Fire", Icon: AnimatedFlameIcon },
  { name: "Emergency", Icon: AnimatedSirenIcon },
];

export default function AnimatedAlertsBasic() {
  return (
    <ul className="grid w-full max-w-lg grid-cols-2 gap-2 text-sm sm:grid-cols-4">
      {icons.map(({ name, Icon }) => (
        // The whole tile plays its icon.
        <li
          key={name}
          data-icon-trigger
          className="flex min-w-0 flex-col items-center gap-3 rounded-lg px-2 py-4 text-center hover:bg-muted"
        >
          <Icon size={32} />
          {name}
        </li>
      ))}
    </ul>
  );
}
