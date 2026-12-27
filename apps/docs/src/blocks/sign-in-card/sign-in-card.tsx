import {
  AuthDescription,
  AuthErrand,
  AuthHeader,
  AuthLegal,
  AuthPage,
  type AuthPageProps,
  AuthPanel,
  AuthTitle,
  Callout,
} from "glowyx-ui";
import { type ReactNode, useId } from "react";
import {
  forgotHref as ourForgotHref,
  legal as ourLegal,
  locale as ourLocale,
  providers as ourProviders,
  signUp as ourSignUp,
  text,
} from "./sign-in-card-data";
import { SignInCardForm, type SignInCardFormProps, SignInCardSwitch } from "./sign-in-card-form";

export interface SignInCardProps
  extends Omit<AuthPageProps, "title" | "children" | "render" | "action">,
    Partial<SignInCardFormProps> {
  title?: ReactNode;
  description?: ReactNode;
  /** What somebody signs in for: the page they wanted to open, or an invitation. */
  errand?: ReactNode;
  /** What to know before the start, such as why somebody was signed out. */
  notice?: ReactNode;
  /** A logo above the title, for a page without a header. */
  brand?: ReactNode;
  signUp?: typeof ourSignUp | null;
  legal?: ReactNode;
  /** The level of the title. Default `1`, as it is the page's. */
  headingLevel?: 1 | 2 | 3 | 4 | 5;
}

/** Address, password, passkey and accounts from elsewhere in one quiet card. */
export function SignInCard({
  title = text.title,
  description,
  errand,
  notice,
  brand,
  signUp = ourSignUp,
  legal = ourLegal,
  headingLevel = 1,
  onSignIn,
  passkey,
  onProviderSelect,
  onDone,
  onForgot,
  providers = ourProviders,
  lastProvider,
  withPassword = true,
  forgotHref = ourForgotHref,
  defaultUsername,
  action,
  next,
  home,
  labels,
  locale = ourLocale,
  ...props
}: SignInCardProps) {
  const titleId = useId();
  const Heading = `h${headingLevel}` as "h1";
  return (
    <AuthPage words="start" aria-labelledby={titleId} {...props} render={<section />}>
      <AuthPanel>
        {errand && <AuthErrand>{errand}</AuthErrand>}
        <AuthHeader>
          {brand}
          <AuthTitle id={titleId} render={<Heading />}>
            {title}
          </AuthTitle>
          {description && <AuthDescription>{description}</AuthDescription>}
          {signUp && <SignInCardSwitch {...signUp} next={next} />}
        </AuthHeader>
        {notice && (
          <Callout tone="info" size="sm">
            {notice}
          </Callout>
        )}
        <SignInCardForm
          onSignIn={onSignIn}
          passkey={passkey}
          onProviderSelect={onProviderSelect}
          onDone={onDone}
          onForgot={onForgot}
          providers={providers}
          lastProvider={lastProvider}
          withPassword={withPassword}
          forgotHref={forgotHref}
          defaultUsername={defaultUsername}
          action={action}
          next={next}
          home={home}
          labels={labels}
          locale={locale}
        />
      </AuthPanel>
      {legal && <AuthLegal>{legal}</AuthLegal>}
    </AuthPage>
  );
}
