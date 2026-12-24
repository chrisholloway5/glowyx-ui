import { IconTile } from "glowyx-ui";
import { ArrowUpRight } from "lucide-react";

export default function IconTileInACard() {
  return (
    <a
      href="#exports"
      className="group block w-full max-w-xs rounded-lg border border-border bg-card p-6 text-card-foreground no-underline shadow-xs transition-colors hover:border-input focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 motion-reduce:transition-none"
    >
      <IconTile variant="glow" size="lg">
        <ArrowUpRight className="transition-[translate] duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none" />
      </IconTile>
      <h4 className="mt-4 font-semibold">Send your data on</h4>
      <p className="mt-1 text-muted-foreground text-sm">
        Every night, a fresh copy of your orders in your own storage.
      </p>
    </a>
  );
}
