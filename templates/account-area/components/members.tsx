"use client";

import { InviteTeam } from "@/components/invite-team/invite-team";
import { SettingsMembers } from "@/components/settings-members/settings-members";
import { inside, site } from "@/content/site";
import type { DataOf } from "@/lib/acts";
import { useFormats } from "@/lib/formats";
import { roles } from "@/lib/rights";
import { useChange, useSession } from "./session";
import { rolesFor } from "./settings-members/settings-members-rules";

export function Members({ data }: { data: DataOf<"team"> }) {
  const { name, seats, seatPrice, members, invitations, requests } = data;
  const change = useChange();
  const { locale, timeZone } = useFormats();
  const { me } = useSession();
  const who = members.find(({ id }) => id === me?.id);
  // Nobody makes somebody an owner before they have come: that is done here, once they are in.
  const given = rolesFor({ me: who, roles }).filter(({ id }) => id !== "owner");
  const open = (invitations ?? []).filter(({ expiresAt }) => Date.parse(expiresAt) > Date.now());
  const nameOf = (id: string) => members.find((member) => member.id === id)?.name ?? "somebody";
  const whom = (ids: readonly string[]) =>
    ids.length === 1 ? nameOf(ids[0] ?? "") : `${ids.length} people`;
  return (
    <>
      <SettingsMembers
        locale={locale}
        timeZone={timeZone}
        team={{ name, seats }}
        me={who}
        members={members}
        invitations={invitations}
        requests={requests}
        roles={roles}
        {...(seats === null && {
          labels: { count: () => "As a guest you see the owners of the place and yourself." },
        })}
        seatsHref={me?.rights.includes("plan") ? `${inside.plan.href}#seats` : null}
        inviteHref="#invite"
        actions={{
          setRole: ({ ids, role }) =>
            change("setRole", { ids, role }, { action: `change the role of ${whom(ids)}` }),
          suspend: ({ ids, isSuspended }) => change("suspend", { ids, isSuspended }),
          remove: (ids) => change("removeMembers", { ids }, { action: `remove ${whom(ids)}` }),
          leave: async () => {
            const said = await change("leavePlace", null, {
              action: `leave ${name}`,
              isQuiet: true,
            });
            // Everything that was loaded belongs to the place, so it all goes.
            if (said.ok) window.location.replace(inside.keys.href);
            return said;
          },
          sendAgain: (id) => change("sendInvitationAgain", { id }),
          withdraw: (id) => change("withdrawInvitation", { id }),
          answer: async (answer) => {
            const said = await change("answerRequest", answer, { action: "give this role" });
            return said.ok ? { ok: true } : said;
          },
        }}
      />
      {given.length > 0 && (
        <InviteTeam
          team={{
            name,
            seats: { total: seats ?? 0, used: members.length },
            seatPrice: { amount: seatPrice, currency: site.currency },
            members: members.map(({ email }) => email),
            invited: open.map(({ email }) => email),
          }}
          roles={given.map((role) => ({ value: role.id, label: role.name, text: role.text }))}
          // One link for all would open the door to whoever it is handed on to.
          linkDays={null}
          actions={{
            send: (invitation) =>
              change("invite", invitation, { action: `invite people to ${name}` }),
            makeLink: async () => ({ ok: false }),
            endLink: async () => ({ ok: false }),
          }}
        />
      )}
    </>
  );
}
