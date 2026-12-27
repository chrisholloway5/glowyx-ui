"use client";

import { SignupForm } from "glowyx-ui";
import type { ReactNode } from "react";
import { labels as ourLabels } from "./newsletter-inline-data";
import { subscribe } from "./newsletter-inline-sample";

export interface NewsletterInlineFormProps {
  note: ReactNode;
  consent: ReactNode;
  privacyHref: string | undefined;
  /** Where the browser sends the address without a script. */
  action: string | undefined;
  labels: Partial<typeof ourLabels> | undefined;
}

/** The field and its answer: the one part of the section that runs in the browser. */
export function NewsletterInlineForm({
  consent,
  labels: ownLabels,
  ...props
}: NewsletterInlineFormProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { empty, invalid, failed, confirm, done, sample, wrong, edit, privacy } = labels;
  return (
    <SignupForm
      {...props}
      size="lg"
      consent={consent || false}
      onSubscribe={subscribe}
      label={labels.email}
      placeholder={labels.example}
      buttonLabel={labels.subscribe}
      labels={{
        empty,
        invalid,
        failed,
        consent: labels.consent,
        confirm: (email) => (
          <>
            {confirm(email)} <span className="block text-muted-foreground text-xs/4">{sample}</span>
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
