"use client";

import { Banner, BannerClose, BannerContent, Button, FloatingButton } from "glowyx-ui";
import { PhoneIcon } from "lucide-react";
import { useRef, useState } from "react";

export default function SpeedDialWithABanner() {
  const page = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(true);
  return (
    // "contain" makes this box the window for what is fixed. In an app, leave it out, and the target too.
    <div className="h-72 w-full max-w-md rounded-lg border border-border [contain:paint]">
      <div ref={page} className="h-full p-6">
        <FloatingButton aria-label="Call us">
          <PhoneIcon aria-hidden="true" />
        </FloatingButton>
        <Button variant="outline" size="sm" disabled={open} onClick={() => setOpen(true)}>
          Show the banner
        </Button>
        <Banner
          position="bottom"
          target={page}
          open={open}
          onOpenChange={setOpen}
          tone="default"
          label="Opening hours"
        >
          <BannerContent>On 24 December we are here until noon.</BannerContent>
          <BannerClose />
        </Banner>
      </div>
    </div>
  );
}
