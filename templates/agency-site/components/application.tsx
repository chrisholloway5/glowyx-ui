"use client";

import { JobPageForm, type JobPageFormProps } from "@/components/job-page/job-page-form";
import { application as words } from "@/content/forms";
import { isPretend, sendApplication } from "@/lib/server";

/** The form of a job, and where it goes. */
export function Application({ labels, ...props }: Omit<JobPageFormProps, "onSend">) {
  return (
    <JobPageForm
      {...props}
      onSend={sendApplication}
      labels={isPretend ? { ...labels, ...words.pretend } : labels}
    />
  );
}
