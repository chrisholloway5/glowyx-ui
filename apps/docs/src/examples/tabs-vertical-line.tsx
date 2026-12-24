import { Tabs, TabsContent, TabsIndicator, TabsList, TabsTrigger } from "glowyx-ui";
import { Bell, CreditCard, UserRound } from "lucide-react";

export default function TabsVerticalLine() {
  return (
    <Tabs defaultValue="account" orientation="vertical" className="w-full max-w-lg gap-5">
      <TabsList variant="line" aria-label="Settings">
        <TabsTrigger value="account">
          <UserRound aria-hidden="true" />
          Account
        </TabsTrigger>
        <TabsTrigger value="alerts">
          <Bell aria-hidden="true" />
          Alerts
        </TabsTrigger>
        <TabsTrigger value="billing">
          <CreditCard aria-hidden="true" />
          Billing
        </TabsTrigger>
        <TabsIndicator />
      </TabsList>
      <TabsContent value="account" className="py-2 text-sm">
        Your name, your address and how you sign in.
      </TabsContent>
      <TabsContent value="alerts" className="py-2 text-sm">
        What reaches you by email, and at what time of day.
      </TabsContent>
      <TabsContent value="billing" className="py-2 text-sm">
        Your plan, your card and every invoice so far.
      </TabsContent>
    </Tabs>
  );
}
