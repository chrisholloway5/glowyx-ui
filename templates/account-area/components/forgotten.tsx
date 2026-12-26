"use client";

import { ask } from "@/lib/ask";
import { ForgotPassword } from "./forgot-password/forgot-password";

export const Forgotten = () => (
  <ForgotPassword onRequest={({ email }) => ask("askNewPassword", { email })} />
);
