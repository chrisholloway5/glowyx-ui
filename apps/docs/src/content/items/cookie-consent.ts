import type {
  ConsentCategory,
  ConsentGateOwnProps,
  CookieConsentOwnProps,
  CookieConsentProviderProps,
  CookiePreferencesProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const providerProps: PropDocs<Omit<CookieConsentProviderProps, "children">> = {
  categories: {
    type: "ConsentCategory[]",
    description:
      "What people can allow or refuse. A category that you add later is asked for by itself. Its fields are in the next table.",
  },
  onConsentChange: {
    type: "(consent, { granted, withdrawn }) => void",
    description:
      "Called after each answer, also one in another tab. withdrawn holds the ids that were taken away: delete their cookies. It isn't called for an answer from an earlier visit.",
  },
  version: {
    type: "string | number",
    description: "Change it when a purpose changes: everybody is asked again.",
  },
  days: {
    type: "number",
    default: "180",
    description: "After so many days people are asked again.",
  },
  store: {
    type: '"cookie" | "local" | "session" | RememberedStore',
    default: '"cookie"',
    description:
      "Where the answer is kept. A server can read the cookie. A store of your own may be the person's account.",
  },
  name: {
    type: "string",
    default: '"cookie-consent"',
    description:
      'The name of the cookie, or the key in another store. "" keeps nothing, for a preview that asks each time.',
  },
  serverValue: {
    type: "Consent | null",
    description:
      "What readConsent has found in the request, null included. The page is then right in its first HTML.",
  },
  regionNeedsConsent: {
    type: "boolean",
    default: "true",
    description:
      "false where the law lets you begin without asking: everything is allowed until somebody refuses. It waits for the browser, which may object, unless privacySignal says so on the server.",
  },
  privacySignal: {
    type: "boolean",
    description:
      "Whether the browser sends Global Privacy Control, which counts as a refusal. It is read in the browser. On a server pass whether the Sec-GPC header is 1.",
  },
  consentMode: {
    type: "boolean",
    default: "false",
    description: "Tells Google's tags what is allowed, by way of window.dataLayer.",
  },
  labels: {
    type: "Partial<CookieConsentLabels>",
    description:
      "The words, for your language: region, reject, accept, choose, save, required, services(count), preferences, preferencesDescription, privacySignal, close, saved, held(title) and show.",
  },
};

const categoryRows: PropDocs<ConsentCategory> = {
  id: {
    type: "string",
    description: 'A short name for your code, such as "analytics". It is what is stored.',
  },
  title: { type: "string", description: "The name that people read." },
  description: { type: "string", description: "What it is for, in one plain sentence." },
  required: {
    type: "boolean",
    default: "false",
    description: "The page can't work without it. It is always on, and nobody is asked.",
  },
  services: {
    type: "{ name, purpose, duration }[]",
    description: "What is in it, for those who want to know exactly. They unfold below it.",
  },
  signals: {
    type: "ConsentSignal[]",
    description:
      "What it stands for in Google's consent mode. The ids analytics, marketing, functional and preferences need none.",
  },
};

const questionProps: PropDocs<CookieConsentOwnProps> = {
  variant: {
    type: '"bar" | "corner" | "center"',
    default: '"bar"',
    description:
      "A bar across the bottom, a card in the corner, or a dialog that stops people until they have answered.",
  },
  details: {
    type: '"link" | "inline"',
    default: '"link"',
    description:
      "Where the categories are: in CookiePreferences, behind a button, or unfolded in place. inline is for the corner and the center.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The text, the padding and the height of the buttons.",
  },
  title: {
    type: "ReactNode",
    default: '"Cookies on this site"',
    description: "The first line. In the center it names the dialog.",
  },
  description: {
    type: "ReactNode",
    description: "What you ask, and for what. Two lines are enough.",
  },
  children: {
    type: "ReactNode",
    description: "After the description, such as a link to your privacy policy.",
  },
  container: {
    type: "RefObject<HTMLElement | null>",
    description: "The element that scrolls, when it isn't the page, for a bar or a card inside it.",
  },
};

const preferencesProps: PropDocs<CookiePreferencesProps> = {
  title: {
    type: "ReactNode",
    default: '"Cookie settings"',
    description: "The heading. The default comes from the provider's labels.",
  },
  description: { type: "ReactNode", description: "The line below the heading." },
  container: containerRow("the window"),
};

const gateProps: PropDocs<ConsentGateOwnProps> = {
  category: { type: "string", description: "The id of the category that has to be allowed." },
  children: {
    type: "ReactNode",
    description: "Mounted only once it is allowed: a script, a map, a video.",
  },
  fallback: {
    type: "ReactNode",
    description:
      "What stands there before. Without it, a box that says why, with a button that allows the category. null for what can't be seen, such as a script.",
  },
  actionLabel: {
    type: "string",
    default: '"Allow and show"',
    description: 'The words of the button in that box, such as "Show the video".',
  },
};

export default {
  kind: "component",
  id: "cookie-consent",
  title: "Cookie Consent",
  description: "Asks which cookies may be set, keeps the answer and lets people change it.",
  category: "feedback",
  keywords: ["cookie banner", "gdpr", "privacy", "consent mode", "tracking", "ccpa", "gpc"],
  imports: [
    "CookieConsent",
    "CookieConsentProvider",
    "CookiePreferences",
    "CookiePreferencesTrigger",
  ],
  usageImports: [{ from: "react", names: ["type ReactNode"] }],
  usage:
    'const categories = [\n  { id: "necessary", title: "Necessary", description: "Keeps you signed in.", required: true },\n  { id: "analytics", title: "Analytics", description: "Counts which pages are read." },\n];\n\nexport function Site({ children }: { children: ReactNode }) {\n  return (\n    <CookieConsentProvider categories={categories}>\n      <CookieConsent />\n      <main>{children}</main>\n      <footer>\n        <CookiePreferencesTrigger />\n      </footer>\n      <CookiePreferences />\n    </CookieConsentProvider>\n  );\n}',
  examples: [
    "cookie-consent-basic",
    "cookie-consent-corner",
    "cookie-consent-preferences",
    "cookie-consent-gate",
    "cookie-consent-footer",
  ],
  exampleTitles: {
    "cookie-consent-corner": "A card in the corner",
    "cookie-consent-preferences": "A switch for each kind",
    "cookie-consent-gate": "A video that asks first",
    "cookie-consent-footer": "The link that opens it again",
  },
  notes: [
    {
      id: "law",
      title: "Help, not legal advice",
      text: "The defaults follow what European regulators ask for: refusing is as easy as accepting, nothing is switched on beforehand, and an answer can be taken back at any time. So both buttons always look the same, and no prop changes that. Whether your page keeps the law depends on your categories, your words and what your scripts do. Ask somebody who knows the law where you are.",
    },
    {
      id: "gate",
      title: "Nothing loads before the answer",
      text: "The question alone holds nothing back. Put each script that needs consent into a `ConsentGate`, and leave out its tag elsewhere. With `fallback={null}` it leaves no trace while it waits.",
      code: '<ConsentGate category="analytics" fallback={null}>\n  <script async src="https://stats.example.com/count.js" />\n</ConsentGate>',
    },
    {
      id: "withdraw",
      title: "When somebody takes it back",
      text: "A script that has run can't be undone from here. In `onConsentChange` delete the cookies of what is in `withdrawn`, and load the page again if a script goes on by itself.",
      code: '<CookieConsentProvider\n  categories={categories}\n  onConsentChange={(consent, { withdrawn }) => {\n    if (withdrawn.includes("analytics")) stopCounting();\n  }}\n/>',
    },
    {
      id: "own-code",
      title: "In your own code",
      text: "`useConsent()` gives `consent` (such as `{ necessary: true, analytics: false }`), `decided`, `known` and `privacySignal`, and the functions `allow(id)`, `deny(id)`, `save(consent)` and `openPreferences()`. Without an id, `allow` and `deny` mean all. Allowing one category, as the button of a `ConsentGate` does, leaves the question open for the others.",
    },
    {
      id: "server",
      title: "Read on a server",
      text: "On a static page the question appears once the browser has read the cookie, and somebody who has answered never sees it. A server can know before: `readConsent` takes the request's `Cookie` header, and with its answer in `serverValue` the first HTML is right. Give both the same `name`, `version` and `days`. If you copied the source, import it from `@/lib/consent-record`.",
      code: 'const list = await headers();\n\n<CookieConsentProvider\n  categories={categories}\n  serverValue={readConsent(list.get("cookie"))}\n  privacySignal={list.get("sec-gpc") === "1"}\n/>',
    },
    {
      id: "consent-mode",
      title: "Google's consent mode",
      text: "With `consentMode` the provider sends the default (all denied) when the page wakes up, and an update after each answer. Load Google's tag after that, or it doesn't know the default. A category with an id of your own says in `signals` what it stands for.",
    },
    {
      id: "privacy-signal",
      title: "Browsers that have answered already",
      text: "Some browsers send Global Privacy Control. It counts as a refusal of everything optional, so nobody is asked again. The preferences say so, and people can still switch something on there.",
    },
    {
      id: "end-of-page",
      title: "Room at the end of the page",
      text: "The provider adds as much room after its children as the bar or the card takes, until it is answered. So the last links of a page can be scrolled clear of it: put the whole page into the provider. With a `container` of your own, leave the room at its end yourself.",
      code: '<div ref={scroller} className="overflow-y-auto">\n  <Article />\n  <div className="h-[var(--glowyx-inset-bottom,0px)]" />\n</div>',
    },
  ],
  props: [
    { component: "CookieConsentProvider", rows: providerProps },
    { component: "ConsentCategory", rows: categoryRows },
    { component: "CookieConsent", rows: questionProps, inherits: renderNote("div") },
    { component: "CookiePreferences", rows: preferencesProps },
    { component: "ConsentGate", rows: gateProps, inherits: renderNote("div") },
    {
      component: "CookieConsentActions",
      rows: {
        size: {
          type: '"sm" | "md"',
          default: '"md"',
          description:
            "The height of both buttons, 32 or 40px. For a question of your own: it holds the two answers.",
        },
      },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      variant: ["bar", "corner", "center"],
      details: ["link", "inline"],
      size: ["sm", "md"],
    },
    except: [
      {
        when: { variant: ["bar"], details: ["inline"] },
        why: "Unfolded, a bar would cover the page. It opens the preferences instead.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves through the question, which comes first on the page." },
    { keys: "Enter or Space", action: "Answers, or opens the preferences." },
    { keys: "Space", action: "On a switch in the preferences, allows or refuses one kind." },
    {
      keys: "Escape",
      action: "Closes the preferences without an answer. It never answers the question.",
    },
  ],
  accessibility:
    'The bar and the card are a region named "Cookies". They take no focus by themselves and don\'t cover what has it. The center is a modal dialog. The switches that unfold in place get the focus. After an answer a short sentence is announced, and the focus goes to the start of the page only if it was in the question. The preferences give it back to what opened them. When a ConsentGate shows what it held back, the focus goes there.',
  motion:
    "The bar and the card fade in and rise by 16px over 200 ms. With reduced motion they are there at once.",
  size: {
    limit: 5500,
    why: "The provider, the question in three forms, the preferences and the gate, which share one state.",
  },
  variables: [
    {
      name: "--glowyx-cookie-consent-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of a card in a corner of the page.",
    },
    {
      name: "--glowyx-cookie-consent-width",
      default: "24rem",
      description: "How wide a card in a corner of the page gets.",
    },
  ],
} as const satisfies Item;
