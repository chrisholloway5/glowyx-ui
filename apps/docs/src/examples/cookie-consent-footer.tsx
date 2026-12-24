import { CookieConsentProvider, CookiePreferences, CookiePreferencesTrigger } from "glowyx-ui";

const categories = [
  {
    id: "necessary",
    title: "Necessary",
    description: "Remembers your language.",
    required: true,
  },
  { id: "analytics", title: "Analytics", description: "Counts which pages are read." },
];

export default function CookieConsentFooter() {
  return (
    <CookieConsentProvider categories={categories} name="">
      <footer className="flex w-full flex-wrap items-center justify-between gap-x-8 gap-y-3 border-border border-t pt-5 text-muted-foreground text-sm">
        <p>Mill Lane Bakery, 12 Mill Lane</p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          <li>
            <a href="#imprint" className="inline-flex min-h-6 items-center hover:underline">
              Imprint
            </a>
          </li>
          <li>
            <a href="#privacy" className="inline-flex min-h-6 items-center hover:underline">
              Privacy
            </a>
          </li>
          <li>
            <CookiePreferencesTrigger />
          </li>
        </ul>
      </footer>
      <CookiePreferences />
    </CookieConsentProvider>
  );
}
