"use client";

import { SignInCard } from "@/components/sign-in-card/sign-in-card";
import { pages } from "@/content/site";
import { ask } from "@/lib/ask";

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
