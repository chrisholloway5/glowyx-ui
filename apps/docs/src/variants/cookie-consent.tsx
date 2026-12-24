"use client";

import { Button, CookieConsent, CookieConsentProvider, CookiePreferences } from "glowyx-ui";
import { useRef, useState } from "react";
import type { CombinationOf } from "../content/item.ts";
import type cookieConsent from "../content/items/cookie-consent.ts";

const categories = [
  { id: "necessary", title: "Necessary", description: "Keeps you signed in.", required: true },
  { id: "analytics", title: "Analytics", description: "Counts which pages are read." },
];

export default function CookieConsentVariant({
  variant,
  details,
  size,
}: CombinationOf<typeof cookieConsent>) {
  const page = useRef<HTMLDivElement>(null);
  const [asks, setAsks] = useState(variant !== "center");
  const question = <CookieConsent {...{ variant, details, size }} container={page} />;
  return (
    <CookieConsentProvider categories={categories} name="">
      {variant === "center" ? (
        // A window in the middle of the screen: one at a time.
        <>
          <Button variant="outline" size={size} onClick={() => setAsks(true)}>
            Ask, {size}, {details}
          </Button>
          {asks && question}
        </>
      ) : (
        <div
          ref={page}
          className="relative h-112 w-[min(100%,40rem)] min-w-72 overflow-hidden rounded-lg border border-border contain-layout"
        >
          {question}
        </div>
      )}
      <CookiePreferences />
    </CookieConsentProvider>
  );
}
