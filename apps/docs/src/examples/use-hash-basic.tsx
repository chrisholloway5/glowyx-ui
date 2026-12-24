"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger, useHash } from "glowyx-ui";

const tabs = ["details", "delivery", "care"];

export default function UseHashBasic() {
  const [hash, setHash] = useHash();
  // Anybody can write anything into an address.
  const tab = tabs.includes(hash) ? hash : "details";

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <p
        dir="ltr"
        className="wrap-anywhere rounded-lg border border-border bg-muted px-3 py-2 font-mono text-sm"
      >
        shop.example/teapot<span className="text-primary">#{tab}</span>
      </p>
      <Tabs value={tab} onValueChange={(next) => setHash(String(next))}>
        <TabsList aria-label="Teapot">
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="delivery">Delivery</TabsTrigger>
          <TabsTrigger value="care">Care</TabsTrigger>
        </TabsList>
        <TabsContent value="details" className="text-sm">
          Stoneware, for four cups. The lid holds while you pour.
        </TabsContent>
        <TabsContent value="delivery" className="text-sm">
          It leaves us the next working day, wrapped in paper.
        </TabsContent>
        <TabsContent value="care" className="text-sm">
          Rinse it with hot water. No soap, and not in the dishwasher.
        </TabsContent>
      </Tabs>
    </div>
  );
}
