"use client";

import { SignupForm } from "glowyx-ui";
import type { ReactNode } from "react";
import { labels as ourLabels } from "./newsletter-preview-data";
import { subscribe } from "./newsletter-preview-sample";

export interface NewsletterPreviewFormProps {
  note: ReactNode;
  privacyHref: string | undefined;
  /** Where the browser sends the address without a script. */
  action: string | undefined;
  labels: Partial<typeof ourLabels> | undefined;
}

/** The field and its answer: the one part of the section that runs in the browser. */
export function NewsletterPreviewForm({ labels: ownLabels, ...props }: NewsletterPreviewFormProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { empty, invalid, failed, confirm, done, sample, wrong, edit, privacy } = labels;
  return (
    <SignupForm
      {...props}
      size="lg"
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
