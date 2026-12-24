"use client";

import {
  CookieConsent,
  CookieConsentProvider,
  CookiePreferences,
  CookiePreferencesTrigger,
} from "glowyx-ui";
import { useRef } from "react";

const categories = [
  {
    id: "necessary",
    title: "Necessary",
    description: "Keeps your language and your basket.",
    required: true,
  },
  { id: "analytics", title: "Analytics", description: "Counts which pages are read." },
];

export default function CookieConsentCorner() {
  const page = useRef<HTMLDivElement>(null);
  return (
    // Without a name nothing is kept, and this example asks each time. Leave it out in your app.
    <CookieConsentProvider categories={categories} name="">
      {/* This box stands for the page. In an app you need neither it nor the container. */}
      <div
        ref={page}
        className="relative h-136 w-full overflow-hidden rounded-lg border border-border contain-layout"
      >
        <CookieConsent
          variant="corner"
          details="inline"
          size="sm"
          title="May we count your visit?"
          description="It tells us which pages help. We don't follow you to other sites."
          container={page}
        />
        <div className="p-6 text-sm">
          <CookiePreferencesTrigger className="text-muted-foreground" />
        </div>
      </div>
      <CookiePreferences />
    </CookieConsentProvider>
  );
}
