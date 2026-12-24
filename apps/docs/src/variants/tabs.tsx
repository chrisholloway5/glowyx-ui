import { Tabs, TabsContent, TabsList, TabsTrigger } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/tabs.ts";

export default function TabsVariant({
  variant,
  size,
  orientation,
  overflow,
  state,
}: CombinationOf<typeof item>) {
  return (
    <Tabs
      defaultValue={state === "selected" ? "activity" : "files"}
      orientation={orientation}
      className="w-60 max-w-full"
    >
      <TabsList variant={variant} size={size} overflow={overflow} aria-label="Project">
        <TabsTrigger value="activity" disabled={state === "disabled"}>
          Activity
        </TabsTrigger>
        <TabsTrigger value="files">Files</TabsTrigger>
        {orientation === "horizontal" && <TabsTrigger value="people">People</TabsTrigger>}
        {orientation === "horizontal" && <TabsTrigger value="plans">Plans</TabsTrigger>}
      </TabsList>
      <TabsContent value="activity" className="text-sm">
        Merged today.
      </TabsContent>
      <TabsContent value="files" className="text-sm">
        Three files.
      </TabsContent>
    </Tabs>
  );
}
