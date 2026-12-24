"use client";

import {
  Button,
  CookieConsentProvider,
  CookiePreferences,
  CookiePreferencesTrigger,
  useConsent,
} from "glowyx-ui";

const categories = [
  {
    id: "necessary",
    title: "Necessary",
    description: "Keeps you signed in and remembers your basket. The shop can't work without it.",
    required: true,
    services: [
      { name: "session", purpose: "Knows that it is still you", duration: "Until you sign out" },
      { name: "cookie-consent", purpose: "Remembers what you choose here", duration: "180 days" },
    ],
  },
  {
    id: "analytics",
    title: "Analytics",
    description: "Counts which pages are read, without your name.",
    services: [
      { name: "visits", purpose: "Tells a new visit from a second one", duration: "13 months" },
    ],
  },
  {
    id: "marketing",
    title: "Marketing",
    description: "Lets other sites show you what you have looked at here.",
  },
];

function Allowed() {
  const { consent } = useConsent();
  const titles = categories.filter(({ id }) => consent[id]).map(({ title }) => title);
  return <p className="text-muted-foreground text-sm">Allowed now: {titles.join(", ")}</p>;
}

export default function CookieConsentPreferences() {
  return (
    // Without a name nothing is kept, and this example starts anew each time. Leave it out in your app.
    <CookieConsentProvider categories={categories} name="">
      <div className="flex flex-col items-center gap-3">
        <CookiePreferencesTrigger render={<Button variant="outline" />} />
        <Allowed />
      </div>
      <CookiePreferences />
    </CookieConsentProvider>
  );
}
