import type { Item } from "../item.ts";

// Without `exports`: the templates take the parts from their own file, and they stay out of glowyx-ui.
export default {
  kind: "lib",
  id: "auth-providers",
  title: "Auth Providers",
  description:
    "The buttons of Auth Parts to sign in with an account from elsewhere, which need a script.",
} as const satisfies Item;
