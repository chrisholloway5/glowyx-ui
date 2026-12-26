import { Backdrop, BackdropContent, BackdropLayer, GridPattern, Heading, Text } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type backdrop from "../content/items/backdrop.ts";

export default function BackdropVariant({ surface, align, panel }: CombinationOf<typeof backdrop>) {
  return (
    <Backdrop surface={surface} className="w-72 max-w-full rounded-lg">
      <BackdropLayer>
        <GridPattern quiet={panel === "none"} speed={0} />
      </BackdropLayer>
      <BackdropContent align={align} panel={panel} className="max-w-48">
        <Heading level={3} size="title-sm">
          Old maps
        </Heading>
        <Text size="body-sm" tone="muted">
          Of rivers that moved.
        </Text>
      </BackdropContent>
    </Backdrop>
  );
}
