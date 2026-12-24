import { Tabs, TabsContent, TabsList, TabsTrigger } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/tabs.ts";

export default function TabsVariant({ orientation, state }: CombinationOf<typeof item>) {
  return (
    <Tabs defaultValue="overview" orientation={orientation}>
      <TabsList aria-label="Project">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="activity" disabled={state === "disabled"}>
          Activity
        </TabsTrigger>
      </TabsList>
      <TabsContent value="overview" className="text-sm">
        Three tasks are due.
      </TabsContent>
      <TabsContent value="activity" className="text-sm">
        Merged two hours ago.
      </TabsContent>
    </Tabs>
  );
}
