import { Tabs, TabsContent, TabsCount, TabsIndicator, TabsList, TabsTrigger } from "glowyx-ui";

export default function TabsCounts() {
  return (
    <Tabs defaultValue="open" className="w-full max-w-md">
      <TabsList variant="ghost" fullWidth aria-label="Requests">
        <TabsTrigger value="open">
          Open
          <TabsCount value={12} />
        </TabsTrigger>
        <TabsTrigger value="closed">
          Closed
          <TabsCount value={1482} />
        </TabsTrigger>
        <TabsTrigger value="yours">
          Yours
          <TabsCount value={0} />
        </TabsTrigger>
        <TabsIndicator />
      </TabsList>
      <TabsContent value="open" className="text-sm">
        The oldest one has waited for two days.
      </TabsContent>
      <TabsContent value="closed" className="text-sm">
        Most of them were answered within a day.
      </TabsContent>
      <TabsContent value="yours" className="text-sm">
        Nothing waits for you.
      </TabsContent>
    </Tabs>
  );
}
