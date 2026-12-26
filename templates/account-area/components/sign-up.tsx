"use client";

import { pages, passwordLength } from "@/content/site";
import { ask } from "@/lib/ask";
import { SignUpCard } from "./sign-up-card/sign-up-card";

export const SignUp = () => (
  <SignUpCard
    home={pages.keys.href}
    minLength={passwordLength}
    onSignUp={({ name, email, password, news }) => ask("signUp", { name, email, password, news })}
  />
);
