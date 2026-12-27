import { AuthErrand, AuthHeader, AuthPage, type AuthPageProps, AuthTitle } from "glowyx-ui";
import { type ReactNode, useId } from "react";
import {
  changeHref as ourChangeHref,
  locale as ourLocale,
  to as ourTo,
  text,
} from "./verify-code-data";
import { VerifyCodeForm, type VerifyCodeFormProps, VerifyCodeTo } from "./verify-code-form";

export interface VerifyCodeProps
  extends Omit<AuthPageProps, "title" | "children" | "render">,
    Partial<Omit<VerifyCodeFormProps, "children">> {
  title?: ReactNode;
  /** Where the code went, as people may see it: "+44 7700 900 1··". */
  to?: string;
  /** Where somebody goes whose address or number that isn't. `null` has no way. */
  changeHref?: string | null;
  /** What the way is for: an invitation, or the page somebody wanted to open. */
  errand?: ReactNode;
  /** A logo above the title, for a page without a header. */
  brand?: ReactNode;
  /** The level of the title. Default `1`, as it is the page's. */
  headingLevel?: 1 | 2 | 3 | 4 | 5;
}

/** Six digits from a mail or a text message, filled in by the phone, a paste or by hand. */
export function VerifyCode({
  title = text.title,
  to = ourTo,
  changeHref = ourChangeHref,
  errand,
  brand,
  headingLevel = 1,
  onVerify,
  onResend,
  onCall,
  onDone,
  length = 6,
  expiresIn,
  lasts = text.lasts,
  resendId,
  waits = [30, 60, 120],
  focusOnLoad = false,
  next,
  home,
  labels,
  locale = ourLocale,
  ...props
}: VerifyCodeProps) {
  const titleId = useId();
  const Heading = `h${headingLevel}` as "h1";
  return (
    <AuthPage words="start" aria-labelledby={titleId} {...props} render={<section />}>
      <VerifyCodeForm
        onVerify={onVerify}
        onResend={onResend}
        onCall={onCall}
        onDone={onDone}
        length={length}
        expiresIn={expiresIn}
        lasts={lasts}
        resendId={resendId}
        waits={waits}
        focusOnLoad={focusOnLoad}
        next={next}
        home={home}
        labels={labels}
        locale={locale}
      >
        {errand && <AuthErrand>{errand}</AuthErrand>}
        <AuthHeader>
          {brand}
          <AuthTitle id={titleId} render={<Heading />}>
            {title}
          </AuthTitle>
          <VerifyCodeTo
            to={to}
            length={length}
            changeHref={changeHref}
            next={next}
            labels={labels}
          />
        </AuthHeader>
      </VerifyCodeForm>
    </AuthPage>
  );
}
