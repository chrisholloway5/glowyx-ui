"use client";

import { InviteAccept } from "@/components/invite-accept/invite-accept";
import { pages, passwordLength } from "@/content/site";
import { ask } from "@/lib/ask";
import { useMailLink } from "@/lib/mail-link";
import { AtTheDoor, Waiting } from "./at-the-door";

/** Where an invitation leads, for people with an account and without one. */
export function Invitation() {
  const { link, problem, again } = useMailLink("invite");
  if (link === undefined) {
    return <Waiting title={pages.invite.title} problem={problem} onAgain={again} />;
  }
  if (link === null || "dead" in link) {
    return (
      <AtTheDoor
        title={link ? "We don’t know this invitation" : "Open the link in the mail"}
        action={{ label: pages.start.title, href: pages.start.href }}
      >
        {link
          ? "A part of the link may be missing. Open it once more from the mail, or ask whoever invited you for a new one."
          : "Whoever invited you has a mail sent to you, and its link leads here. No mail? Ask them to which address it went."}
      </AtTheDoor>
    );
  }
  return (
    <InviteAccept
      key={link.email}
      invite={{
        inviter: { name: link.invitedBy },
        workspace: { name: link.place },
        email: link.email,
        people: link.people,
        faces: link.faces,
        lastDay: link.lastDay,
      }}
      role={`You come as ${link.role}. ${link.roleText}`}
      state={link.state}
      signedInAs={link.signedInAs}
      minLength={passwordLength}
      home={pages.keys.href}
      onJoin={() => ask("joinPlace", null)}
      onSignUp={({ name, password }) => ask("joinAsNew", { name, password })}
      onAsk={(values) => ask("askInviter", values)}
    />
  );
}
