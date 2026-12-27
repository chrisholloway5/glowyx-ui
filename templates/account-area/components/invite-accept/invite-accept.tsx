import { AuthPage, type AuthPageProps } from "glowyx-ui";
import { useId } from "react";
import {
  companyHref as ourCompanyHref,
  invite as ourInvite,
  laterHref as ourLaterHref,
  locale as ourLocale,
  signInHref as ourSignInHref,
  switchHref as ourSwitchHref,
  text,
} from "./invite-accept-data";
import { InviteAcceptForm, type InviteAcceptFormProps } from "./invite-accept-form";

export interface InviteAcceptProps
  extends Omit<AuthPageProps, "role" | "title" | "children" | "render" | "action">,
    Partial<Omit<InviteAcceptFormProps, "titleId">> {}

/** Says who invites whom into what, and has a way for the wrong account and for a dead link. */
export function InviteAccept({
  invite = ourInvite,
  role = text.role,
  state = "ready",
  signedInAs = "",
  allowOther = false,
  headingLevel = 1,
  onJoin,
  onSignUp,
  onAsk,
  onDone,
  signInHref = ourSignInHref,
  switchHref = ourSwitchHref,
  companyHref = ourCompanyHref,
  laterHref = ourLaterHref,
  minLength = 15,
  action,
  next,
  home,
  labels,
  strength,
  locale = ourLocale,
  ...props
}: InviteAcceptProps) {
  const titleId = useId();
  return (
    <AuthPage words="start" aria-labelledby={titleId} {...props} render={<section />}>
      <InviteAcceptForm
        invite={invite}
        role={role}
        state={state}
        signedInAs={signedInAs}
        allowOther={allowOther}
        headingLevel={headingLevel}
        onJoin={onJoin}
        onSignUp={onSignUp}
        onAsk={onAsk}
        onDone={onDone}
        signInHref={signInHref}
        switchHref={switchHref}
        companyHref={companyHref}
        laterHref={laterHref}
        minLength={minLength}
        action={action}
        next={next}
        home={home}
        labels={labels}
        strength={strength}
        locale={locale}
        titleId={titleId}
      />
    </AuthPage>
  );
}
