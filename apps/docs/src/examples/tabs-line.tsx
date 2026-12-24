import { Tabs, TabsContent, TabsIndicator, TabsList, TabsTrigger } from "glowyx-ui";

export default function TabsLine() {
  return (
    <div className="w-full max-w-xl">
      <h3 className="mb-2 font-semibold text-xl">Garden Room</h3>
      <Tabs defaultValue="plan">
        <TabsList variant="line" aria-label="Garden Room">
          <TabsTrigger value="plan">Plan</TabsTrigger>
          <TabsTrigger value="costs">Costs</TabsTrigger>
          <TabsTrigger value="people">People</TabsTrigger>
          <TabsIndicator />
        </TabsList>
        <TabsContent value="plan" className="pt-1 text-sm">
          The floor goes in next week. The windows follow on the 14th.
        </TabsContent>
        <TabsContent value="costs" className="pt-1 text-sm">
          Two thirds of the budget is spent, and the roof is paid for.
        </TabsContent>
        <TabsContent value="people" className="pt-1 text-sm">
          Four people can change the plan. Six more can read it.
        </TabsContent>
      </Tabs>
    </div>
  );
}
