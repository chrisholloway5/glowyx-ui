import { TabNav, TabNavCount, TabNavLink } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type tabNav from "../content/items/tab-nav.ts";

export default function TabNavVariant({
  variant,
  size,
  overflow,
  state,
}: CombinationOf<typeof tabNav>) {
  return (
    <TabNav
      label="Project"
      variant={variant}
      size={size}
      overflow={overflow}
      className="w-56 max-w-full"
    >
      <TabNavLink href="#" current={state === "current"} disabled={state === "disabled"}>
        Files
        <TabNavCount value={8} />
      </TabNavLink>
      <TabNavLink href="#">Activity</TabNavLink>
      <TabNavLink href="#">Settings</TabNavLink>
    </TabNav>
  );
}
