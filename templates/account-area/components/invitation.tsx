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
        action={{ label: pages.signIn.title, href: pages.signIn.href }}
      >
        {link
          ? "Have you joined already? Then sign in. Otherwise a part of the link may be missing, or the invitation was taken back: ask whoever sent it for a new one."
          : "Have you joined already? Then sign in. Otherwise a mail was sent to you, and its link leads here. No mail? Ask whoever invited you to which address it went."}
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
