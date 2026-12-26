"use client";

import { EmailField, SignupForm } from "glowyx-ui";

export default function SignupFormNarrow() {
  return (
    <aside className="flex w-full max-w-md flex-wrap gap-8">
      <section aria-labelledby="letter" className="w-60">
        <h3 id="letter" className="mb-3 font-semibold">
          The field letter
        </h3>
        <SignupForm
          aria-labelledby="letter"
          onSubscribe={async () => {}}
          note="Four times a year."
        />
      </section>
      <section aria-labelledby="news" className="w-60">
        <h3 id="news" className="mb-3 font-semibold">
          Short news
        </h3>
        {/* An Email Field in the input's place asks back when a provider looks mistyped. */}
        <SignupForm aria-labelledby="news" layout="stacked" onSubscribe={async () => {}}>
          <EmailField />
        </SignupForm>
      </section>
    </aside>
  );
}
