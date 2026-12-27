import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "auth-providers",
  title: "Auth Providers",
  description:
    "The buttons of Auth Parts to sign in with an account from elsewhere, which need a script.",
  exports: [
    "AuthProviderOption",
    "AuthProviders",
    "AuthProvidersLabels",
    "AuthProvidersOwnProps",
    "AuthProvidersProps",
  ],
} as const satisfies Item;
