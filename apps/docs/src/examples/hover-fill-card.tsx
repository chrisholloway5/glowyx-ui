import { HoverFill } from "glowyx-ui";
import { ArrowUpRight } from "lucide-react";

const stays = [
  {
    title: "The boathouse",
    text: "Two beds, a stove, and the lake at the door.",
    href: "#boathouse",
  },
  { title: "The loft", text: "One room under the roof with a view of the hills.", href: "#loft" },
];

export default function HoverFillCard() {
  return (
    <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-2">
      {stays.map(({ title, text, href }) => (
        <a
          key={href}
          href={href}
          className="group relative isolate flex min-h-44 flex-col rounded-xl border border-border bg-card p-6 text-card-foreground focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <HoverFill color="var(--foreground)" textColor="var(--background)" duration={0.6} />
          <ArrowUpRight aria-hidden="true" className="ms-auto size-5 rtl:-scale-x-100" />
          <span className="mt-auto font-semibold text-xl">{title}</span>
          <span className="mt-1 text-muted-foreground text-sm group-data-filled:text-inherit">
            {text}
          </span>
        </a>
      ))}
    </div>
  );
}
