"use client";

import { useState } from "react";
import { NewPassword } from "@/components/new-password/new-password";
import { pages, passwordLength } from "@/content/site";
import { ask } from "@/lib/ask";
import { openMailLink, useOtherMail } from "@/lib/mail-link";

/** Where the mail for a new password leads. lib/mail-link.ts has taken the secret out of the address. */
export function PasswordLink() {
  const round = useOtherMail();
  /** Whether the server knows whom a new link would be for. */
  const [isKnown, setIsKnown] = useState(true);
  return (
    <NewPassword
      key={round}
      minLength={passwordLength}
      home={pages.keys.href}
      onCheckLink={async () => {
        const link = await openMailLink("password");
        setIsKnown(!!link && !("dead" in link && link.dead === "unknown"));
        if (link === null) return { ok: false, dead: "unknown" };
        return "dead" in link ? { ok: false, dead: link.dead } : { ok: true, ...link };
      }}
      {...(isKnown && { onNewLink: () => ask("sendLinkAgain", { kind: "password" }) })}
      onSave={({ password, signOutOthers }) => ask("setPassword", { password, signOutOthers })}
    />
  );
}
