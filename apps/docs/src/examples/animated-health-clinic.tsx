import {
  AnimatedIconDefaults,
  AnimatedPillIcon,
  AnimatedStethoscopeIcon,
  AnimatedSyringeIcon,
  AnimatedToothIcon,
} from "glowyx-ui";

const services = [
  { name: "General practice", text: "Same-day visits until 18:00", Icon: AnimatedStethoscopeIcon },
  { name: "Dentist", text: "Check-ups, fillings and cleaning", Icon: AnimatedToothIcon },
  { name: "Vaccinations", text: "Flu and travel, without a wait", Icon: AnimatedSyringeIcon },
  { name: "Repeat prescriptions", text: "Ready within one working day", Icon: AnimatedPillIcon },
];

export default function AnimatedHealthClinic() {
  return (
    <AnimatedIconDefaults look="duotone" size="lg">
      <ul className="grid w-full max-w-2xl grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-3">
        {services.map(({ name, text, Icon }) => (
          <li key={name} className="min-w-0">
            {/* The link is the trigger: its icon plays for the pointer and for the keyboard. */}
            <a
              href="#services"
              className="flex h-full gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground hover:bg-muted focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
            >
              <Icon className="mt-0.5 text-primary forced-colors:text-inherit" />
              <span className="min-w-0">
                <span className="block font-medium">{name}</span>
                <span className="block text-muted-foreground text-sm">{text}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </AnimatedIconDefaults>
  );
}
