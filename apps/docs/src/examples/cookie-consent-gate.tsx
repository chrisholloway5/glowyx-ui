"use client";

import { ConsentGate, CookieConsentProvider, useConsent } from "glowyx-ui";
import { PlayIcon } from "lucide-react";

const categories = [
  { id: "video", title: "Videos", description: "Shows films that another company sends." },
];

function Withdraw() {
  const { consent, deny } = useConsent();
  if (!consent.video) return null;
  return (
    <button
      type="button"
      onClick={() => deny("video")}
      className="self-start text-muted-foreground text-sm underline underline-offset-4"
    >
      Don't show videos any more
    </button>
  );
}

export default function CookieConsentGate() {
  return (
    // Without a name nothing is kept, and this example starts anew each time. Leave it out in your app.
    <CookieConsentProvider categories={categories} name="">
      <div className="flex w-full max-w-lg flex-col gap-3">
        <ConsentGate
          category="video"
          actionLabel="Show the video"
          className="min-h-72 rounded-lg [&>*]:min-h-72"
        >
          {/* Your player goes here: an iframe, say. It isn't loaded before somebody allows it. */}
          <div className="flex flex-col items-center justify-center gap-3 rounded-lg bg-primary p-6 text-center text-primary-foreground">
            <PlayIcon aria-hidden="true" className="size-10" />
            <p className="font-medium">The harbour at five in the morning</p>
          </div>
        </ConsentGate>
        <Withdraw />
      </div>
    </CookieConsentProvider>
  );
}
