import { AuthErrand, AuthPage, type AuthPageProps, CheckInboxIllustration } from "glowyx-ui";
import { type ReactNode, useId } from "react";
import {
  email as ourEmail,
  locale as ourLocale,
  signIn as ourSignIn,
  text,
} from "./check-inbox-data";
import { CheckInboxForm, type CheckInboxFormProps } from "./check-inbox-form";

export interface CheckInboxProps
  extends Omit<AuthPageProps, "title" | "children" | "render">,
    Partial<Omit<CheckInboxFormProps, "titleId">> {
  /** What the way is for: an invitation, or the page somebody wanted to open. */
  errand?: ReactNode;
  /** A logo above the title, for a page without a header. */
  brand?: ReactNode;
  /** The level of the title. Default `1`, as it is the page's. */
  headingLevel?: 1 | 2 | 3 | 4 | 5;
}

const envelope = (
  <CheckInboxIllustration // The drawing has room at its sides. Its ground stands where the words begin.
    className="-ms-4 w-32 @max-[30rem]/auth-page:-ms-2.5 @max-[30rem]/auth-page:w-20"
  />
);

/** Says which mail to look for, sends it again and lets people mend a wrong address. */
export function CheckInbox({
  picture = envelope,
  title = text.title,
  lead = text.lead,
  mail = text.mail,
  hint = text.hint,
  lasts = text.lasts,
  errand,
  brand,
  signIn = ourSignIn,
  email = ourEmail,
  headingLevel = 1,
  onResend,
  onChangeAddress,
  onCheck,
  checkEvery = 5,
  defaultStatus = "sent",
  onDone,
  codeHref,
  resendId,
  waits = [30, 60, 120],
  next,
  home,
  labels,
  locale = ourLocale,
  ...props
}: CheckInboxProps) {
  const titleId = useId();
  return (
    <AuthPage words="start" aria-labelledby={titleId} {...props} render={<section />}>
      <CheckInboxForm
        // Another address from outside is another mail.
        key={email}
        errand={errand && <AuthErrand>{errand}</AuthErrand>}
        brand={brand}
        picture={picture}
        title={title}
        lead={lead}
        mail={mail}
        hint={hint}
        lasts={lasts}
        signIn={signIn}
        email={email}
        onResend={onResend}
        onChangeAddress={onChangeAddress}
        onCheck={onCheck}
        checkEvery={checkEvery}
        defaultStatus={defaultStatus}
        onDone={onDone}
        codeHref={codeHref}
        resendId={resendId}
        waits={waits}
        next={next}
        home={home}
        labels={labels}
        locale={locale}
        titleId={titleId}
        headingLevel={headingLevel}
      />
    </AuthPage>
  );
}
