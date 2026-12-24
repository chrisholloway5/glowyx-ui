"use client";

import { Banner, BannerActions, BannerClose, BannerContent, Button } from "glowyx-ui";
import { useState } from "react";

export default function BannerNewVersion() {
  const [released, setReleased] = useState(false);
  return (
    <div className="flex w-full flex-col items-start gap-4">
      <Banner
        open={released}
        onOpenChange={setReleased}
        variant="outline"
        size="sm"
        align="center"
        label="New version"
      >
        <BannerContent>A new version is ready. Reload the page to use it.</BannerContent>
        <BannerActions>
          <Button size="sm" onClick={() => setReleased(false)}>
            Reload
          </Button>
        </BannerActions>
        <BannerClose label="Not now" />
      </Banner>
      <Button size="sm" variant="outline" disabled={released} onClick={() => setReleased(true)}>
        Release a version
      </Button>
    </div>
  );
}
