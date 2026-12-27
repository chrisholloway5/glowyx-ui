import { AuthErrand, AuthPage, type AuthPageProps, AuthPanel } from "glowyx-ui";
import { type ReactNode, useId } from "react";
import {
  account as ourAccount,
  cancelHref as ourCancelHref,
  country as ourCountry,
  fileName as ourFileName,
  kinds as ourKinds,
  locale as ourLocale,
  text,
} from "./two-step-setup-data";
import { TwoStepSetupForm, type TwoStepSetupFormProps } from "./two-step-setup-form";

export interface TwoStepSetupProps
  extends Omit<AuthPageProps, "title" | "children" | "render">,
    Partial<Omit<TwoStepSetupFormProps, "titleId">> {
  /** What the way is for: an invitation, or the page somebody wanted to open. */
  errand?: ReactNode;
}

/** Switches on the second step: an app, a passkey or messages, one try, and codes to save. */
export function TwoStepSetup({
  title = text.title,
  description = text.description,
  errand,
  brand,
  headingLevel = 1,
  account = ourAccount,
  kinds = ourKinds,
  only,
  onStart,
  onConfirm,
  passkey,
  onMakeCodes,
  onDone,
  daysLeft,
  cancelHref = ourCancelHref,
  length = 6,
  waits = [30, 60, 120],
  country = ourCountry,
  fileName = ourFileName,
  next,
  home,
  labels,
  locale = ourLocale,
  ...props
}: TwoStepSetupProps) {
  const titleId = useId();
  return (
    <AuthPage words="start" aria-labelledby={titleId} {...props} render={<section />}>
      <AuthPanel size={only ? "sm" : "lg"}>
        {errand && <AuthErrand>{errand}</AuthErrand>}
        <TwoStepSetupForm
          title={title}
          description={description}
          brand={brand}
          headingLevel={headingLevel}
          account={account}
          kinds={kinds}
          only={only}
          onStart={onStart}
          onConfirm={onConfirm}
          passkey={passkey}
          onMakeCodes={onMakeCodes}
          onDone={onDone}
          daysLeft={daysLeft}
          cancelHref={cancelHref}
          length={length}
          waits={waits}
          country={country}
          fileName={fileName}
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
