import { Tabs, TabsContent, TabsList, TabsTrigger } from "glowyx-ui";

export default function TabsVertical() {
  return (
    <Tabs defaultValue="general" orientation="vertical" className="w-full max-w-sm">
      <TabsList aria-label="Account settings">
        <TabsTrigger value="general">General</TabsTrigger>
        <TabsTrigger value="notifications">Notifications</TabsTrigger>
        <TabsTrigger value="privacy">Privacy</TabsTrigger>
      </TabsList>
      <TabsContent value="general" className="text-sm">
        Update your name, language and time zone.
      </TabsContent>
      <TabsContent value="notifications" className="text-sm">
        Choose which events send you an email.
      </TabsContent>
      <TabsContent value="privacy" className="text-sm">
        Decide who can see your profile and activity.
      </TabsContent>
    </Tabs>
  );
}
