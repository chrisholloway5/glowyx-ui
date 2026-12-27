import {
  AnimatedCircleCheckIcon,
  AnimatedCircleXIcon,
  AnimatedIconDefaults,
  AnimatedWarningIcon,
} from "glowyx-ui";

const findings = [
  {
    name: "The site answers",
    text: "In 0.3 seconds, from five places",
    Icon: AnimatedCircleCheckIcon,
    color: "text-success",
  },
  {
    name: "The certificate runs out soon",
    text: "It is good for nine more days",
    Icon: AnimatedWarningIcon,
    color: "text-warning-text",
  },
  {
    name: "Mail doesn't arrive",
    text: "The domain names no server for it",
    Icon: AnimatedCircleXIcon,
    color: "text-destructive",
  },
];

export default function AnimatedAlertsChecks() {
  return (
    <AnimatedIconDefaults look="duotone" size="lg">
      <ul className="w-full max-w-sm divide-y divide-border rounded-lg border border-border">
        {findings.map(({ name, text, Icon, color }) => (
          <li key={name}>
            {/* The link plays its sign, for the pointer and for the keyboard. */}
            <a
              href="#checks"
              className="flex items-start gap-3 p-4 hover:bg-muted focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
            >
              <Icon className={`${color} forced-colors:text-inherit`} />
              <span className="min-w-0">
                <span className="block font-medium text-sm leading-6">{name}</span>
                <span className="block text-muted-foreground text-sm">{text}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </AnimatedIconDefaults>
  );
}
