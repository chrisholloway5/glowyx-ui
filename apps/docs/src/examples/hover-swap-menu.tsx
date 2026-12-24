import { HoverSwap } from "glowyx-ui";

const pages = [
  { name: "Workshop", href: "#workshop" },
  { name: "Chairs & stools", href: "#chairs" },
  { name: "Repairs", href: "#repairs" },
  { name: "Find us", href: "#find-us" },
];

export default function HoverSwapMenu() {
  return (
    <nav aria-label="Large menu" className="w-full max-w-md">
      <ul className="space-y-1">
        {pages.map(({ name, href }) => (
          <li key={href}>
            <a
              href={href}
              className="inline-block rounded-md px-2 py-1 font-semibold text-4xl tracking-tight focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              <HoverSwap by="letter">{name}</HoverSwap>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
