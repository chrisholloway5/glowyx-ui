import { AuthErrand, AuthPage, type AuthPageProps, AuthPanel } from "glowyx-ui";
import { type ReactNode, useId } from "react";
import {
  labels as ourLabels,
  linkMinutes as ourLinkMinutes,
  locale as ourLocale,
  otherWays as ourOtherWays,
  signIn as ourSignIn,
  text,
} from "./forgot-password-data";
import {
  ForgotPasswordForm,
  type ForgotPasswordFormProps,
  ForgotPasswordOthers,
} from "./forgot-password-form";

export interface ForgotPasswordProps
  extends Omit<AuthPageProps, "title" | "children" | "render" | "action">,
    Partial<Omit<ForgotPasswordFormProps, "titleId">> {
  /** What the way is for: the page somebody wanted to open. */
  errand?: ReactNode;
  otherWays?: typeof ourOtherWays;
  /** What to know before the start, such as that a link has run out. */
  notice?: ReactNode;
  /** A logo above the title, for a page without a header. */
  brand?: ReactNode;
  /** The level of the title. Default `1`, as it is the page's. */
  headingLevel?: 1 | 2 | 3 | 4 | 5;
}

/** Asks for the address and sends a link, without telling who has an account. */
export function ForgotPassword({
  title = text.title,
  description = text.description,
  errand,
  notice,
  brand,
  signIn = ourSignIn,
  otherWays = ourOtherWays,
  headingLevel = 1,
  onRequest,
  defaultEmail,
  defaultSent,
  waits = [30, 60, 120],
  linkMinutes = ourLinkMinutes,
  action,
  next,
  labels,
  locale = ourLocale,
  ...props
}: ForgotPasswordProps) {
  const titleId = useId();
  return (
    <AuthPage words="start" aria-labelledby={titleId} {...props} render={<section />}>
      <AuthPanel>
        {errand && <AuthErrand>{errand}</AuthErrand>}
        <ForgotPasswordForm
          title={title}
          description={description}
          notice={notice}
          brand={brand}
          signIn={signIn}
          onRequest={onRequest}
          defaultEmail={defaultEmail}
          defaultSent={defaultSent}
          waits={waits}
          linkMinutes={linkMinutes}
          action={action}
          next={next}
          labels={labels}
          locale={locale}
          titleId={titleId}
          headingLevel={headingLevel}
        />
        {otherWays.length > 0 && (
          <ForgotPasswordOthers
            title={labels?.othersTitle ?? ourLabels.othersTitle}
            ways={otherWays}
            next={next}
          />
        )}
      </AuthPanel>
    </AuthPage>
  );
}
