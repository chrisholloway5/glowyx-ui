"use client";

import { SignupForm } from "glowyx-ui";

async function subscribe({ email, consent }: { email: string; consent?: boolean | undefined }) {
  await new Promise((resolve) => setTimeout(resolve, 700));
  // Keep the sentence they agreed to and the time beside the address.
  return consent && email ? { confirm: true } : { error: "Tick the box to go on." };
}

export default function SignupFormConsent() {
  return (
    <SignupForm
      layout="row"
      className="max-w-md"
      onSubscribe={subscribe}
      consent={
        <>
          Write to me about new workshops. <a href="#privacy">What we do with your address</a>
        </>
      }
    />
  );
}
