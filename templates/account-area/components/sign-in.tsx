"use client";

import { pages } from "@/content/site";
import { ask } from "@/lib/ask";
import { SignInCard } from "./sign-in-card/sign-in-card";

export const SignIn = () => (
  <SignInCard
    home={pages.keys.href}
    // There is none yet. sign-in-card.tsx says what it needs from your server.
    passkey={null}
    onSignIn={(values) => {
      const next = new URLSearchParams(window.location.search).get("next");
      return ask("signIn", { ...values, next });
    }}
  />
);
