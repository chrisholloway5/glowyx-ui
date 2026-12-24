import {
  AnimatedAppleIcon,
  AnimatedBandageIcon,
  AnimatedDropletIcon,
  AnimatedDumbbellIcon,
  AnimatedHeartPulseIcon,
  AnimatedLeafIcon,
  AnimatedPawIcon,
  AnimatedPillIcon,
  AnimatedRunningIcon,
  AnimatedStethoscopeIcon,
  AnimatedSyringeIcon,
  AnimatedToothIcon,
} from "glowyx-ui";

const icons = [
  { name: "Heart", Icon: AnimatedHeartPulseIcon },
  { name: "Stethoscope", Icon: AnimatedStethoscopeIcon },
  { name: "Pill", Icon: AnimatedPillIcon },
  { name: "Syringe", Icon: AnimatedSyringeIcon },
  { name: "Tooth", Icon: AnimatedToothIcon },
  { name: "Bandage", Icon: AnimatedBandageIcon },
  { name: "Dumbbell", Icon: AnimatedDumbbellIcon },
  { name: "Running", Icon: AnimatedRunningIcon },
  { name: "Apple", Icon: AnimatedAppleIcon },
  { name: "Droplet", Icon: AnimatedDropletIcon },
  { name: "Leaf", Icon: AnimatedLeafIcon },
  { name: "Paw", Icon: AnimatedPawIcon },
];

export default function AnimatedHealthBasic() {
  return (
    <ul className="grid w-full max-w-2xl grid-cols-2 gap-2 text-sm sm:grid-cols-4 md:grid-cols-6">
      {icons.map(({ name, Icon }) => (
        // The whole tile plays its icon.
        <li
          key={name}
          data-icon-trigger
          className="flex min-w-0 flex-col items-center gap-3 rounded-lg px-2 py-4 text-center hover:bg-muted"
        >
          <Icon size={36} look="duotone" />
          {name}
        </li>
      ))}
    </ul>
  );
}
