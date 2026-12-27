import type { SessionTimeoutLabels, SessionTimeoutOwnProps, SessionTimeoutProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const own: PropDocs<SessionTimeoutOwnProps & Pick<SessionTimeoutProps, "container">> = {
  expiresAt: {
    type: "number | string | Date | null",
    description:
      "When the session ends, as the server says: milliseconds, a Date, or a text with its zone. A later one closes the warning, and null means that it has no end.",
  },
  idle: {
    type: "number",
    description:
      "Ends the session after so many minutes in which nobody has pressed, typed, scrolled or moved the mouse, in any tab. Together with expiresAt, whichever comes first. 0 is no limit.",
  },
  warnBefore: {
    type: "number",
    default: "120",
    description:
      "How long before the end it warns, in seconds: 20 or more, as people need the time to answer. A session that is hardly longer is warned about halfway.",
  },
  onExtend: {
    type: "() => SessionMoment | void | Promise<…>",
    description:
      "Asks the server for more time. Needed with expiresAt: return the new end, or a promise of it, or pass a later expiresAt. While it runs the button loads. When it throws, people can try again.",
  },
  onSignOut: {
    type: "() => unknown",
    description:
      "Signs out at once. Without it there is no button for it. Afterwards the window says so, unless you change expiresAt meanwhile, such as to null.",
  },
  onExpire: {
    type: "() => void",
    description:
      "Called once when the session is over, but not in the tab where somebody pressed Sign out now.",
  },
  onSignIn: {
    type: "() => SessionMoment | void | Promise<…>",
    description:
      "Signs in again while the page stays, such as in a window of its own. Return the new end, as in onExtend. Without it the button loads the page anew.",
  },
  channel: {
    type: "string | null",
    default: '"glowyx-session"',
    description:
      "Tabs of the same site with the same name share activity and the answer. null keeps this tab to itself.",
  },
  timer: {
    type: '"ring" | "text"',
    default: '"ring"',
    description: "A ring that empties, or only the time in the text.",
  },
  title: {
    type: "ReactNode",
    default: '"Are you still there?"',
    description: "Names the warning.",
  },
  description: {
    type: "ReactNode | ((time: string) => ReactNode)",
    description:
      'The text of the warning, or a function that gets the time left in words, such as "2 minutes".',
  },
  expired: {
    type: "ReactNode | ((renew) => ReactNode)",
    description:
      "What stands in the window once the session is over, in place of its text and button, such as a form to sign in. A function gets renew: call it with the new end to go on.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the time in words. Default: the visitor's own.",
  },
  labels: {
    type: "Partial<SessionTimeoutLabels>",
    description: "The other words. See the table below.",
  },
  container: containerRow("the window"),
};

const labels: PropDocs<SessionTimeoutLabels> = {
  extend: {
    type: "string",
    default: '"Stay signed in"',
    description: "The button that keeps the session.",
  },
  signOut: {
    type: "string",
    default: '"Sign out now"',
    description: "The button that ends it.",
  },
  failed: {
    type: "string",
    default: '"Something went wrong. Try again."',
    description: "Shown when onExtend, onSignOut or onSignIn fails.",
  },
  timeLeft: {
    type: "(time: string) => string",
    default: '"1 minute left before you are signed out"',
    description: "Said to screen readers as the time runs out.",
  },
  tabTitle: {
    type: "string",
    default: '"Signing out soon"',
    description: "The title of the browser's tab while it is in the background.",
  },
  expiredTitle: {
    type: "string",
    default: '"You were signed out"',
    description: "Names the window afterwards.",
  },
  expiredDescription: {
    type: "string",
    default: '"This page is still as you left it. Sign in again to go on."',
    description: "The text under it.",
  },
  signIn: {
    type: "string",
    default: '"Sign in again"',
    description: "The button in it.",
  },
};

export default {
  kind: "component",
  id: "session-timeout",
  title: "Session Timeout",
  description: "Warns before somebody is signed out and lets them stay with one press.",
  category: "overlays",
  keywords: [
    "session expired",
    "idle timer",
    "auto logout",
    "inactivity",
    "keep alive",
    "stay signed in",
    "sign out warning",
  ],
  imports: ["SessionTimeout"],
  usage:
    'export function KeepSession({ expiresAt }: { expiresAt: string }) {\n  return (\n    <SessionTimeout\n      expiresAt={expiresAt}\n      onExtend={async () => {\n        const response = await fetch("/api/session", { method: "POST" });\n        if (!response.ok) throw new Error("The session could not be extended.");\n        const session = await response.json();\n        return session.expiresAt;\n      }}\n      onSignOut={() => window.location.assign("/sign-out")}\n    />\n  );\n}',
  clientUsage: true,
  examples: [
    "session-timeout-basic",
    "session-timeout-idle",
    "session-timeout-expired",
    "session-timeout-failing",
  ],
  picture: { example: "session-timeout-failing", press: "Go on after a long break" },
  exampleTitles: {
    "session-timeout-basic": "With an end that the server knows",
    "session-timeout-idle": "When nobody is there",
    "session-timeout-expired": "Signing in without losing the page",
    "session-timeout-failing": "The server doesn't answer",
  },
  notes: [
    {
      id: "where",
      title: "Where it goes",
      text: "Render it once, in the layout of the part that people see signed in, and not on the page where they sign in: opening a page that has it counts as being signed in, and closes the message in the other tabs. It draws nothing until the warning.",
    },
    {
      id: "end",
      title: "The end is the server's",
      text: "This component only tells people about the end of a session. Your server has to refuse what comes after it. With `expiresAt`, pass on the new end whenever an answer brings one, and nobody who works sees a warning. With `idle` alone, the browser keeps the time, and `onExtend` can be left out.",
    },
    {
      id: "clock",
      title: "Background tabs and sleeping computers",
      text: "It keeps the moment of the end and not a number that it lowers, so it is right as soon as the computer wakes up. If the time was over by then, there is no warning, and the window says that the session has ended. It compares with the visitor's clock. If those of your visitors are often wrong, let the server say how many seconds are left, and add them to `Date.now()`.",
    },
    {
      id: "tabs",
      title: "Several tabs",
      text: "Somebody who works in one tab isn't warned in another, and one answer counts for all. Two apps on one address need two names for `channel`.",
    },
    {
      id: "after",
      title: "After the end",
      text: "The page is covered and stays as it was, so a half-written form isn't lost. Let people sign in again in `onSignIn`, or in the window itself with `expired`. What is under the window can still be seen: if it is private, leave the page in `onExpire`.",
      code: '<SessionTimeout\n  expiresAt={expiresAt}\n  onExtend={extendSession}\n  onExpire={() => router.replace("/sign-in")}\n/>',
    },
  ],
  props: [
    {
      component: "SessionTimeout",
      rows: own,
      inherits: {
        text: "Its className, ref and other props go to the window. For those, see Popup in",
        label: "Base UI Alert Dialog",
        href: baseUi("alert-dialog"),
      },
    },
    { component: "labels", rows: labels },
  ],
  variants: {
    axes: {
      timer: ["ring", "text"],
      state: ["warning", "last-minute", "expired"],
    },
    except: [
      {
        when: { timer: ["text"], state: ["expired"] },
        why: "Once the session is over there is no time to show.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter or Space", action: "Presses Stay signed in, which has the focus." },
    { keys: "Tab", action: "Moves between the buttons. Focus stays inside." },
    { keys: "Escape", action: "Stays signed in. It does nothing once the session is over." },
  ],
  accessibility:
    "An alert dialog, named by its title and described by its text, for WCAG 2.2.1: people have at least 20 seconds, and one press is enough. The time stands in the text in minutes, in the last minute in steps of 20 seconds. Each step is said politely, and the last one at once. The ring is hidden from screen readers. When the session ends while the window is open, that is said, and the focus moves to the button that signs in. On closing, the focus goes back to where it was.",
  motion:
    "Fades and scales in over 150 ms, and the ring empties once a second. With reduced motion on, it appears and disappears at once.",
} as const satisfies Item;
