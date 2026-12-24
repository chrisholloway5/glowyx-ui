/** The package's build writes the icons. Until it has run, this stands in for those of the snippets. */
declare module "glowyx-ui/icons/*" {
  import type { ComponentPropsWithoutRef, ComponentType } from "react";

  type Icon = ComponentType<
    { size?: number | string; title?: string } & ComponentPropsWithoutRef<"svg">
  >;
  export const CalendarIcon: Icon;
  export const TruckDuotoneIcon: Icon;
}
