import { Container } from "glowyx-ui";
import type { CSSProperties } from "react";
import type { CombinationOf } from "../content/item.ts";
import type container from "../content/items/container.ts";

// A tenth of the real widths, so that they fit beside each other in one picture.
const small = {
  prose: "3.6rem",
  sm: "4rem",
  md: "5.6rem",
  lg: "7.2rem",
  xl: "9rem",
  full: "100%",
};

export default function ContainerVariant({ size, align }: CombinationOf<typeof container>) {
  return (
    <div className="w-52 max-w-full rounded-lg border border-border py-2">
      <Container
        size={size}
        align={align}
        gutter={2}
        style={{ "--glowyx-container-width": small[size] } as CSSProperties}
      >
        <div className="h-12 rounded-md border border-primary/30 bg-primary/10" />
      </Container>
    </div>
  );
}
