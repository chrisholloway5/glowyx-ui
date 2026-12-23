import { Tabs, TabsContent, TabsList, TabsTrigger } from "glowyx-ui";

export default function TabsBasic() {
  return (
    <Tabs defaultValue="overview" className="w-full max-w-md">
      <TabsList aria-label="Project">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="activity">Activity</TabsTrigger>
        <TabsTrigger value="settings">Settings</TabsTrigger>
      </TabsList>
      <TabsContent value="overview" className="text-sm">
        Three tasks are due this week, and one is waiting for review.
      </TabsContent>
      <TabsContent value="activity" className="text-sm">
        The last change was merged two hours ago.
      </TabsContent>
      <TabsContent value="settings" className="text-sm">
        Choose who can see this project and who can edit it.
      </TabsContent>
    </Tabs>
  );
}
