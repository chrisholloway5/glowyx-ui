"use client";

import { addressField, Tabs, TabsContent, TabsList, TabsTrigger, useAddressState } from "glowyx-ui";

const tabs = ["overview", "members", "billing"] as const;
const fields = { tab: addressField.choice(tabs, "overview") };

export default function UseAddressStateTabs() {
  const [{ tab }, setState] = useAddressState(fields, { history: "push" });
  return (
    <Tabs value={tab} onValueChange={(next) => setState({ tab: next })} className="w-full max-w-md">
      <TabsList aria-label="Team">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="members">Members</TabsTrigger>
        <TabsTrigger value="billing">Billing</TabsTrigger>
      </TabsList>
      <TabsContent value="overview" className="text-sm">
        Open another tab, then press Back in your browser.
      </TabsContent>
      <TabsContent value="members" className="text-sm">
        Eight people can see this team&apos;s projects.
      </TabsContent>
      <TabsContent value="billing" className="text-sm">
        The next invoice is due on 1 February.
      </TabsContent>
    </Tabs>
  );
}
