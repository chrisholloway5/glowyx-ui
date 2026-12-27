"use client";

import { SignupForm, type SignupFormSubscribe } from "glowyx-ui";
import type { ReactNode } from "react";
import { labels as ourLabels } from "./site-footer-newsletter-data";

/**
 * Stands in for your server, and sends nothing. Put your own request here. Return nothing when all is done,
 * `{ confirm: true }` when a link in a mail comes first, and `{ error }` with a sentence for people.
 * Then take `sample` out below.
 */
const subscribe: SignupFormSubscribe = async () => {
  await new Promise((done) => setTimeout(done, 900));
  return { confirm: true };
};

const sample = <span className="block">This is a sample: nothing was sent.</span>;

export interface SiteFooterNewsletterFormProps {
  note: ReactNode;
  privacyHref: string | undefined;
  /** Where the browser sends the address without a script. */
  action: string | undefined;
  labels: Partial<typeof ourLabels> | undefined;
}

/** The form of the footer: the one part of it that runs in the browser. */
export function SiteFooterNewsletterForm({
  labels: ownLabels,
  ...props
}: SiteFooterNewsletterFormProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { empty, invalid, failed, confirm, done, wrong, edit, privacy } = labels;
  return (
    <SignupForm
      {...props}
      onSubscribe={subscribe}
      label={labels.email}
      labelVisible
      placeholder={labels.example}
      buttonLabel={labels.subscribe}
      labels={{
        empty,
        invalid,
        failed,
        confirm: (email) => (
          <>
            {confirm(email)} {sample}
          </>
        ),
        done,
        wrong,
        edit,
        privacy,
      }}
    />
  );
}
