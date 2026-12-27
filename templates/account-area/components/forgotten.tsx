"use client";

import { ForgotPassword } from "@/components/forgot-password/forgot-password";
import { ask } from "@/lib/ask";

export const Forgotten = () => (
  <ForgotPassword onRequest={({ email }) => ask("askNewPassword", { email })} />
);
