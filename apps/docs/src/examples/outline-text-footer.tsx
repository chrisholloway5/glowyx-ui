import { OutlineText } from "glowyx-ui";

const links = ["Opening hours", "How to find us", "Boat hire", "Write to us"];

export default function OutlineTextFooter() {
  return (
    <footer className="@container w-full border-border border-t pt-8">
      <ul className="flex flex-wrap gap-x-6 gap-y-2 text-muted-foreground text-sm">
        {links.map((link) => (
          <li key={link}>
            <a
              href="#footer"
              className="rounded-sm py-1 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              {link}
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-16 text-center font-extrabold text-[13cqw] leading-none">
        <OutlineText fill="scroll">Low Harbour</OutlineText>
      </p>
    </footer>
  );
}
