"use client";

import { useInView } from "glowyx-ui";
import dynamic from "next/dynamic";
import { useRef } from "react";

export interface SheetFeedbackProps {
  /** The address of the sheet. */
  sheet: string;
}

const FeedbackForm = dynamic(() => import("@/components/feedback-form"), { ssr: false });

/** Whether a sheet helped. Its code comes when somebody has nearly read to the end, since many never do. */
export function SheetFeedback({ sheet }: SheetFeedbackProps) {
  const place = useRef<HTMLDivElement>(null);
  const isNear = useInView(place, { rootMargin: "600px 0px", once: true });
  return (
    <div
      ref={place}
      className="min-h-[calc(3.25rem+1px)] border-x border-b px-3 py-2.5 noscript:hidden print:hidden"
    >
      {isNear && <FeedbackForm sheet={sheet} />}
    </div>
  );
}
