"use client";

import { SignupForm, type SignupFormSubscribe } from "glowyx-ui";
import type { ReactNode } from "react";
import { labels as ourLabels } from "./site-footer-publication-data";

/**
 * Stands in for your server, and sends nothing. Put your own request here. Return nothing when all is done,
 * `{ confirm: true }` when a link in a mail comes first, and `{ error }` with a sentence for people.
 * Then take `sample` out of the labels.
 */
const subscribe: SignupFormSubscribe = async () => {
  await new Promise((done) => setTimeout(done, 900));
  return { confirm: true };
};

export interface SiteFooterPublicationLetterProps {
  note: ReactNode;
  privacyHref: string | undefined;
  /** Where the browser sends the address without a script. */
  action: string | undefined;
  labels: Partial<typeof ourLabels> | undefined;
}

/** The field for the letter: the one part of the footer that runs in the browser. */
export function SiteFooterPublicationLetter({
  labels: ownLabels,
  ...props
}: SiteFooterPublicationLetterProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { empty, invalid, failed, confirm, done, sample, wrong, edit, privacy } = labels;
  return (
    <SignupForm
      {...props}
      onSubscribe={subscribe}
      label={labels.email}
      placeholder={labels.example}
      buttonLabel={labels.subscribe}
      labels={{
        empty,
        invalid,
        failed,
        confirm: (email) => (
          <>
            {confirm(email)} <span className="block">{sample}</span>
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
