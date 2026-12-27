import { AnimatedMailIcon, AnimatedMessageIcon, AnimatedPhoneIcon } from "glowyx-ui";

const ways = [
  {
    Icon: AnimatedMailIcon,
    name: "Write to us",
    detail: "hello@example.com",
    href: "mailto:hello@example.com",
  },
  {
    Icon: AnimatedPhoneIcon,
    name: "Call the workshop",
    detail: "020 7946 0182, weekdays 8 to 5",
    href: "tel:+442079460182",
  },
  { Icon: AnimatedMessageIcon, name: "Chat", detail: "Answers within ten minutes", href: "#chat" },
];

export default function AnimatedCommunicationContact() {
  return (
    <ul className="flex w-full max-w-sm flex-col gap-1">
      {ways.map(({ Icon, name, detail, href }) => (
        <li key={name}>
          <a
            href={href}
            className="flex items-center gap-4 rounded-lg p-3 hover:bg-muted focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <Icon size="lg" look="duotone" className="text-primary" />
            <span className="min-w-0">
              <span className="block font-medium">{name}</span>
              <span className="wrap-anywhere block text-muted-foreground text-sm">{detail}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
