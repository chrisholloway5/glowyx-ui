"use client";

import { SignUpCard } from "@/components/sign-up-card/sign-up-card";
import { pages, passwordLength } from "@/content/site";
import { ask } from "@/lib/ask";

export const SignUp = () => (
  <SignUpCard
    home={pages.keys.href}
    minLength={passwordLength}
    onSignUp={({ name, email, password, news }) => ask("signUp", { name, email, password, news })}
  />
);
