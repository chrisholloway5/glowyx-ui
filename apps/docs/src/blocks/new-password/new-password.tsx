import { AuthErrand, AuthPage, type AuthPageProps, AuthPanel } from "glowyx-ui";
import { type ReactNode, useId } from "react";
import {
  account as ourAccount,
  devices as ourDevices,
  forgotHref as ourForgotHref,
  locale as ourLocale,
  text,
} from "./new-password-data";
import { NewPasswordForm, type NewPasswordFormProps } from "./new-password-form";

export interface NewPasswordProps
  extends Omit<AuthPageProps, "title" | "children" | "render" | "action">,
    Partial<Omit<NewPasswordFormProps, "titleId">> {
  /** What the way is for: an invitation, or the page somebody wanted to open. */
  errand?: ReactNode;
  /** A logo above the title, for a page without a header. */
  brand?: ReactNode;
  /** The level of the title. Default `1`, as it is the page's. */
  headingLevel?: 1 | 2 | 3 | 4 | 5;
}

/** Sets a new password from the link in the mail, and says what happens to other devices. */
export function NewPassword({
  title = text.title,
  description = text.description,
  errand,
  brand,
  account,
  // Our number belongs to our account: it is never said of yours.
  devices = account === undefined ? ourDevices : undefined,
  headingLevel = 1,
  onSave,
  onCheckLink,
  onNewLink,
  dead,
  forgotHref = ourForgotHref,
  token,
  tokenName = "token",
  onDone,
  minLength = 15,
  action,
  next,
  home,
  labels,
  strength,
  locale = ourLocale,
  ...props
}: NewPasswordProps) {
  const titleId = useId();
  return (
    <AuthPage words="start" aria-labelledby={titleId} {...props} render={<section />}>
      <AuthPanel>
        {errand && <AuthErrand>{errand}</AuthErrand>}
        <NewPasswordForm
          title={title}
          description={description}
          brand={brand}
          account={account ?? ourAccount}
          devices={devices}
          onSave={onSave}
          onCheckLink={onCheckLink}
          onNewLink={onNewLink}
          dead={dead}
          forgotHref={forgotHref}
          token={token}
          tokenName={tokenName}
          onDone={onDone}
          minLength={minLength}
          action={action}
          next={next}
          home={home}
          labels={labels}
          strength={strength}
          locale={locale}
          titleId={titleId}
          headingLevel={headingLevel}
        />
      </AuthPanel>
    </AuthPage>
  );
}
