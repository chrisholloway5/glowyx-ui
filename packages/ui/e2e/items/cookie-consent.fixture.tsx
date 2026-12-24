import {
  CookieConsent,
  type CookieConsentProps,
  CookieConsentProvider,
  CookiePreferences,
  CookiePreferencesTrigger,
} from "glowyx-ui";

const categories = [
  { id: "necessary", title: "Necessary", description: "Keeps you signed in.", required: true },
  { id: "analytics", title: "Analytics", description: "Counts which pages are read." },
];

const lines = Array.from({ length: 40 }, (_, at) => `Link ${at + 1}`);

function Page(props: CookieConsentProps) {
  return (
    <CookieConsentProvider categories={categories}>
      <CookieConsent {...props} />
      <main>
        {lines.map((line) => (
          <p key={line}>
            <a href={`#${line}`}>{line}</a>
          </p>
        ))}
      </main>
      <CookiePreferencesTrigger />
      <CookiePreferences />
    </CookieConsentProvider>
  );
}

export const Bar = () => <Page />;
export const Corner = () => <Page variant="corner" />;
export const Center = () => <Page variant="center" />;
