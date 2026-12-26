"use client";

import { SignupForm } from "glowyx-ui";

export default function SignupFormConfirm() {
  return (
    <SignupForm
      className="max-w-md"
      onSubscribe={async () => ({ confirm: true })}
      // Here to show the answer at once. A server that got the form without a script sets it too.
      defaultState={{ status: "confirm", email: "ines@example.com" }}
      note="One letter a month."
      privacyHref="#privacy"
    />
  );
}
