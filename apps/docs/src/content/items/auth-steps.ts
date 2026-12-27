import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "auth-steps",
  title: "Auth Steps",
  description: "Where the steps of signing in lead, how long to wait and where the focus goes.",
  exports: [
    "UseReturnPathOptions",
    "UseReturnPathReturn",
    "UseWaitUntilReturn",
    "secondsToWait",
    "useGoneOn",
    "useReturnPath",
    "useReturns",
    "useStepFocus",
    "useWaitUntil",
  ],
} as const satisfies Item;
