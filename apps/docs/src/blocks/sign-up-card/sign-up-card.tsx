import { cn } from "cn";
import {
  AuthDescription,
  AuthErrand,
  AuthHeader,
  AuthLegal,
  AuthPage,
  type AuthPageProps,
  AuthPanel,
  AuthTitle,
  buttonVariants,
  Callout,
} from "glowyx-ui";
import { type ReactNode, useId } from "react";
import {
  inboxHref as ourInboxHref,
  legal as ourLegal,
  locale as ourLocale,
  providers as ourProviders,
  signIn as ourSignIn,
  text,
} from "./sign-up-card-data";
import { SignUpCardForm, type SignUpCardFormProps, SignUpCardSwitch } from "./sign-up-card-form";

export interface SignUpCardProps
  extends Omit<AuthPageProps, "title" | "children" | "render" | "action">,
    Partial<Omit<SignUpCardFormProps, "signInHref">> {
  title?: ReactNode;
  description?: ReactNode;
  /** What the account is for: an invitation, or the page somebody wanted to open. */
  errand?: ReactNode;
  /** What to know before the start. */
  notice?: ReactNode;
  /** A logo above the title, for a page without a header. */
  brand?: ReactNode;
  signIn?: typeof ourSignIn | null;
  legal?: ReactNode;
  /** While nobody new can come in: why, and where to ask. It takes the place of the form. */
  closed?: { words: ReactNode; action?: ReactNode; href?: string | undefined } | undefined;
  /** The level of the title. Default `1`, as it is the page's. */
  headingLevel?: 1 | 2 | 3 | 4 | 5;
}

/** Name, address and one password with honest advice: an account in under a minute. */
export function SignUpCard({
  title = text.title,
  description = text.description,
  errand,
  notice,
  brand,
  signIn = ourSignIn,
  legal = ourLegal,
  closed,
  headingLevel = 1,
  onSignUp,
  onProviderSelect,
  onDone,
  providers = ourProviders,
  withName = true,
  invitedEmail,
  defaultEmail,
  news = text.news,
  consent,
  minLength = 15,
  inboxHref = ourInboxHref,
  action,
  next,
  home,
  labels,
  strength,
  locale = ourLocale,
  ...props
}: SignUpCardProps) {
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
          {signIn && <SignUpCardSwitch {...signIn} next={next} />}
        </AuthHeader>
        {notice && (
          <Callout tone="info" size="sm">
            {notice}
          </Callout>
        )}
        {closed ? (
          <>
            <p className="wrap-anywhere text-pretty text-sm leading-6">{closed.words}</p>
            {closed.href !== undefined && (
              <a
                href={closed.href}
                className={cn(
                  buttonVariants(),
                  "wrap-anywhere h-auto min-h-10 w-full whitespace-normal py-2 text-center",
                )}
              >
                {closed.action}
              </a>
            )}
          </>
        ) : (
          <SignUpCardForm
            onSignUp={onSignUp}
            onProviderSelect={onProviderSelect}
            onDone={onDone}
            providers={providers}
            withName={withName}
            invitedEmail={invitedEmail}
            defaultEmail={defaultEmail}
            news={news}
            consent={consent}
            minLength={minLength}
            inboxHref={inboxHref}
            signInHref={signIn?.href}
            action={action}
            next={next}
            home={home}
            labels={labels}
            strength={strength}
            locale={locale}
          />
        )}
      </AuthPanel>
      {legal && !closed && <AuthLegal>{legal}</AuthLegal>}
    </AuthPage>
  );
}
