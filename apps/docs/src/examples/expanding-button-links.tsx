import { ExpandingButton } from "glowyx-ui";
import { Mail, MapPin, Phone } from "lucide-react";

const ways = [
  { label: "Send an email", icon: <Mail />, href: "mailto:hello@example.com" },
  { label: "Call the shop", icon: <Phone />, href: "tel:+440000000000" },
  { label: "Find us", icon: <MapPin />, href: "#find-us" },
];

export default function ExpandingButtonLinks() {
  return (
    <ul className="flex flex-wrap gap-2">
      {ways.map(({ label, icon, href }) => (
        <li key={href}>
          <ExpandingButton icon={icon} label={label} variant="outline" render={<a href={href} />} />
        </li>
      ))}
    </ul>
  );
}
