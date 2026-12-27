"use client";

import { SettingsAccount } from "@/components/settings-account/settings-account";
import { SettingsProfile } from "@/components/settings-profile/settings-profile";
import { inside } from "@/content/site";
import type { DataOf } from "@/lib/acts";
import { smallPicture } from "@/lib/small-picture";
import { useChange } from "./session";

export function Profile({ data }: { data: DataOf<"profile"> }) {
  const { profile, account, closeBlocked } = data;
  const change = useChange();
  return (
    <>
      <SettingsProfile
        profile={profile}
        onCheckHandle={async (handle) => {
          const answer = await change("isHandleFree", { handle }, { isQuiet: true });
          if (!answer.ok) throw new Error(answer.message);
          return answer.data ? "free" : "taken";
        }}
        onSave={async ({ picture, ...values }) =>
          change("saveProfile", {
            ...values,
            ...(picture !== undefined && { picture: picture && (await smallPicture(picture)) }),
          })
        }
      />
      <SettingsAccount
        account={account}
        actions={{
          changeEmail: (address) =>
            change("changeEmail", { address }, { action: "change your email address" }),
          cancelChange: () => change("cancelEmailChange", null),
          addEmail: (address) => change("addEmail", { address }, { action: "add an address" }),
          removeEmail: (address) =>
            change("removeEmail", { address }, { action: `remove ${address}` }),
          makeMain: (address) =>
            change("makeMainEmail", { address }, { action: `sign in with ${address}` }),
          sendAgain: (address) => change("sendEmailLink", { address }),
          savePhone: (phone) =>
            change("savePhone", { phone }, { action: "change your telephone number" }),
        }}
        closeHref={inside.closeAccount.href}
        closeBlocked={
          closeBlocked === null
            ? null
            : {
                text: closeBlocked,
                links: [{ label: "Choose another owner", href: inside.members.href }],
              }
        }
      />
    </>
  );
}
