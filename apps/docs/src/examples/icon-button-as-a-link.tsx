import { IconButton, TooltipProvider } from "glowyx-ui";
import { Mail, MapPin, Rss } from "lucide-react";

const links = [
  { label: "Write to us", href: "mailto:hello@example.com", Icon: Mail },
  { label: "Find us on the map", href: "#map", Icon: MapPin },
  { label: "News feed", href: "#feed", Icon: Rss },
];

export default function IconButtonAsALink() {
  return (
    <TooltipProvider>
      <nav aria-label="Contact" className="flex gap-1">
        {links.map(({ label, href, Icon }) => (
          <IconButton key={label} label={label} render={<a href={href} />}>
            <Icon />
          </IconButton>
        ))}
      </nav>
    </TooltipProvider>
  );
}
