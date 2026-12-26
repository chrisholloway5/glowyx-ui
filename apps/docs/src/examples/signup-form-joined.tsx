"use client";

import { SignupForm } from "glowyx-ui";

/** Stands in for a request to your server. */
async function subscribe() {
  await new Promise((resolve) => setTimeout(resolve, 700));
  return "confirm" as const;
}

export default function SignupFormJoined() {
  return (
    <SignupForm
      className="max-w-md"
      onSubscribe={subscribe}
      note="One letter a month on what we have learnt. Leave with one click."
    />
  );
}
