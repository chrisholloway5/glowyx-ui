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
    description: "Keeps you signed in and remembers your basket.",
    required: true,
  },
  {
    id: "analytics",
    title: "Analytics",
    description: "Counts which pages are read, so that we know what to write next.",
  },
];

export default function CookieConsentBasic() {
  const page = useRef<HTMLDivElement>(null);
  return (
    // Without a name nothing is kept, and this example asks each time. Leave it out in your app.
    <CookieConsentProvider categories={categories} name="">
      {/* This box stands for the page. In an app you need neither it nor the container. */}
      <div
        ref={page}
        className="relative h-112 w-full overflow-hidden rounded-lg border border-border contain-layout"
      >
        <CookieConsent container={page}>
          <a href="#privacy" className="text-foreground underline underline-offset-4">
            Read more
          </a>
        </CookieConsent>
        <div className="flex h-full flex-col justify-between p-6 text-sm">
          <div className="flex max-w-prose flex-col gap-2">
            <h4 className="font-semibold text-lg">Bread that takes its time</h4>
            <p className="text-muted-foreground">
              Our dough rests for a day. That is all there is to it, and it is why the loaf keeps
              until Sunday.
            </p>
          </div>
          <footer className="flex flex-wrap gap-x-6 gap-y-2 text-muted-foreground">
            <a href="#privacy" className="hover:underline">
              Privacy
            </a>
            <CookiePreferencesTrigger />
          </footer>
        </div>
      </div>
      <CookiePreferences />
    </CookieConsentProvider>
  );
}
