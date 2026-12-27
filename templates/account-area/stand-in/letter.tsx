"use client";

import { Skeleton } from "glowyx-ui";
import { useEffect, useState } from "react";
import type { Mail } from "@/mails/letters";
import { renderMail } from "@/mails/render";

/** A mail as a mail program shows it. Its links open in this window, as a press in a mail would. */
export function LetterView({ mail }: { mail: Mail }) {
  const [shown, setShown] = useState<{ of: Mail; subject: string; html: string }>();
  useEffect(() => {
    let isWanted = true;
    void renderMail(mail, window.location.origin).then(({ subject, html }) => {
      if (isWanted) setShown({ of: mail, subject, html });
    });
    return () => {
      isWanted = false;
    };
  }, [mail]);
  if (shown?.of !== mail) return <Skeleton className="h-120 w-full" />;
  return (
    <iframe
      title={shown.subject}
      loading="lazy"
      srcDoc={shown.html.replace("<head>", '<head><base target="_top">')}
      sandbox="allow-top-navigation-by-user-activation"
      className="h-120 w-full border border-border bg-white"
    />
  );
}
