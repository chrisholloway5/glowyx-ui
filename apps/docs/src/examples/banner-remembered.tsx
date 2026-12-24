"use client";

import { Banner, BannerActions, BannerClose, BannerContent, Button } from "glowyx-ui";
import { useState } from "react";

export default function BannerRemembered() {
  const [version, setVersion] = useState(1);
  return (
    <div className="flex w-full flex-col items-start gap-4">
      <Banner
        tone="info"
        variant="soft"
        label="Opening hours"
        rememberAs="opening-hours"
        version={version}
      >
        <BannerContent>
          {version === 1
            ? "We are closed on 26 December."
            : "We are closed on 26 December and on 1 January."}
        </BannerContent>
        <BannerActions>
          <a href="#hours">All opening hours</a>
        </BannerActions>
        <BannerClose />
      </Banner>
      <Button size="sm" variant="outline" onClick={() => setVersion(version + 1)}>
        Write a new version
      </Button>
    </div>
  );
}
