"use client";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useWebFont,
  type WebFontSource,
} from "glowyx-ui";
import { useState } from "react";

// A font of the device, so that nothing has to be loaded here. Yours is an address, such as
// "/fonts/fraunces.woff2".
const source: WebFontSource = () =>
  'local("Georgia"), local("Liberation Serif"), local("Noto Serif"), local("Droid Serif")';

export default function UseWebFontOnDemand() {
  const [tab, setTab] = useState("details");
  const { status, fontFamily } = useWebFont("Story Serif", {
    source,
    fallback: "Georgia, serif",
    // Who never opens the story never loads its font.
    when: tab === "story",
  });

  return (
    <Tabs value={tab} onValueChange={setTab} className="w-full max-w-md">
      <TabsList>
        <TabsTrigger value="details">Details</TabsTrigger>
        <TabsTrigger value="story">The story</TabsTrigger>
      </TabsList>
      <TabsContent value="details">
        <p className="text-sm">Oak, oiled by hand. 48 cm high, 6 kg.</p>
      </TabsContent>
      <TabsContent value="story">
        <p className="text-lg" style={{ fontFamily }}>
          The first of these stools stood in a boathouse, where somebody needed a dry place to sit
          and mend nets.
        </p>
        <p className="mt-3 text-muted-foreground text-xs">Its font: {status}</p>
      </TabsContent>
    </Tabs>
  );
}
