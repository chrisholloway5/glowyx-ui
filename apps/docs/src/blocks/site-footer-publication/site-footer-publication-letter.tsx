"use client";

import { SignupForm } from "glowyx-ui";
import type { ReactNode } from "react";
import { labels as ourLabels } from "./site-footer-publication-data";
import { subscribe } from "./site-footer-publication-sample";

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
