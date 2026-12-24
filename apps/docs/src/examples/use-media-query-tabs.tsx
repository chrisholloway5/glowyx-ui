"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger, useMediaQuery } from "glowyx-ui";

export default function UseMediaQueryTabs() {
  // Classes could put the tabs in a column, but the arrow keys and what a screen reader says have to
  // change with them.
  const wide = useMediaQuery("(min-width: 48rem)");

  return (
    <Tabs
      defaultValue="care"
      orientation={wide ? "vertical" : "horizontal"}
      className="w-full max-w-md"
    >
      <TabsList aria-label="About the wool blanket">
        <TabsTrigger value="care">Care</TabsTrigger>
        <TabsTrigger value="size">Size</TabsTrigger>
        <TabsTrigger value="origin">Origin</TabsTrigger>
      </TabsList>
      <TabsContent value="care" className="text-sm">
        Air it often and wash it seldom, by hand and in cold water.
      </TabsContent>
      <TabsContent value="size" className="text-sm">
        140 by 200 cm, and 1.2 kg.
      </TabsContent>
      <TabsContent value="origin" className="text-sm">
        Spun and woven in one valley, from the sheep that graze there.
      </TabsContent>
    </Tabs>
  );
}
