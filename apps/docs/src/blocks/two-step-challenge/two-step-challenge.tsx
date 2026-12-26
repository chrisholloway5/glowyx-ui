import { AuthErrand, AuthPage, type AuthPageProps, AuthPanel } from "glowyx-ui";
import { type ReactNode, useId } from "react";
import {
  account as ourAccount,
  locale as ourLocale,
  newCodesHref as ourNewCodesHref,
  signInHref as ourSignInHref,
  support as ourSupport,
  supportHref as ourSupportHref,
  ways as ourWays,
} from "./two-step-challenge-data";
import { TwoStepChallengeForm, type TwoStepChallengeFormProps } from "./two-step-challenge-form";

export interface TwoStepChallengeProps
  extends Omit<AuthPageProps, "title" | "children" | "render">,
    Partial<Omit<TwoStepChallengeFormProps, "titleId">> {
  /** What the way is for: an invitation, or the page somebody wanted to open. */
  errand?: ReactNode;
}

/** Asks for the second step after a password, and offers every other way when that one is lost. */
export function TwoStepChallenge({
  account = ourAccount,
  ways = ourWays,
  errand,
  brand,
  headingLevel = 1,
  onCheck,
  onSend,
  onTap,
  passkey,
  onDone,
  length = 6,
  rememberDays = 30,
  focusOnLoad = false,
  waits = [30, 60, 120],
  resendId,
  signInHref = ourSignInHref,
  newCodesHref = ourNewCodesHref,
  support = ourSupport,
  supportHref = ourSupportHref,
  next,
  home,
  labels,
  locale = ourLocale,
  ...props
}: TwoStepChallengeProps) {
  const titleId = useId();
  return (
    <AuthPage words="start" aria-labelledby={titleId} {...props} render={<section />}>
      <AuthPanel>
        {errand && <AuthErrand>{errand}</AuthErrand>}
        <TwoStepChallengeForm
          account={account}
          ways={ways}
          brand={brand}
          headingLevel={headingLevel}
          onCheck={onCheck}
          onSend={onSend}
          onTap={onTap}
          passkey={passkey}
          onDone={onDone}
          length={length}
          rememberDays={rememberDays}
          focusOnLoad={focusOnLoad}
          waits={waits}
          resendId={resendId}
          signInHref={signInHref}
          newCodesHref={newCodesHref}
          support={support}
          supportHref={supportHref}
          next={next}
          home={home}
          labels={labels}
          locale={locale}
          titleId={titleId}
        />
      </AuthPanel>
    </AuthPage>
  );
}
