import { DropCap } from "glowyx-ui";

export default function DropCapQuotation() {
  return (
    <figure className="max-w-prose">
      <DropCap render={<blockquote />} tone="glow" className="text-lg leading-8">
        “We never set out to keep bees. A swarm came over the wall one Sunday, settled in the old
        letterbox, and by the evening the postman and my father had agreed that the letters could go
        somewhere else for a while.”
      </DropCap>
      <figcaption className="mt-3 text-muted-foreground text-sm">
        From a talk at the village hall
      </figcaption>
    </figure>
  );
}
