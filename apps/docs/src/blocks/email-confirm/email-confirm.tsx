import {
  EmailButton,
  EmailCode,
  EmailFacts,
  EmailFoot,
  EmailFrame,
  type EmailFrameProps,
  EmailHeading,
  EmailLink,
  EmailLogo,
  EmailSection,
  EmailText,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  type MailBrand,
  brand as ourBrand,
  change as ourChange,
  code as ourCode,
  href as ourHref,
  labels as ourLabels,
  links as ourLinks,
  minutes as ourMinutes,
  sender as ourSender,
  site as ourSite,
  text,
} from "./email-confirm-data";

export interface EmailConfirmProps
  extends Omit<EmailFrameProps, "title" | "preview" | "foot" | "children"> {
  title?: string;
  /** The level of its title: 1 in a mail, and one below your own on a page that shows it. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  preview?: string | null;
  description?: ReactNode;
  unasked?: ReactNode;
  reason?: ReactNode;
  /** `null` for a mail that has only the code. */
  href?: string | null;
  code?: string | null;
  minutes?: number | null;
  site?: string | null;
  change?: { from: string; to: string } | null;
  brand?: MailBrand;
  sender?: { name: string; address?: string };
  links?: typeof ourLinks;
  labels?: Partial<typeof ourLabels>;
}

/**
 * Asks somebody to confirm an address, for `renderEmail`: with a button, with a code, or with both. It has
 * no hooks and no script, so that a server draws it by itself.
 */
export function EmailConfirm({
  href = ourHref,
  code = ourCode,
  minutes = ourMinutes,
  site = ourSite,
  change = ourChange,
  labels: ownLabels,
  title,
  preview,
  description,
  unasked,
  reason = text.reason,
  headingLevel = 1,
  brand = ourBrand,
  sender = ourSender,
  links = ourLinks,
  ...props
}: EmailConfirmProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const words = change
    ? {
        title: labels.changeTitle,
        preview: labels.changePreview,
        description: labels.changeDescription,
        unasked: labels.changeUnasked,
      }
    : text;
  const heading = title ?? words.title;
  // `null` leaves a text out. Only what isn't given comes from the data.
  const or = <Own, Ours>(own: Own | undefined, ours: Ours) => (own === undefined ? ours : own);
  const line = or(preview, words.preview);
  const says = or(description, words.description);
  const calm = or(unasked, words.unasked);
  const holds = href ? (code ? labels.bothHold : labels.buttonHolds) : labels.codeHolds;
  const time = minutes === null ? null : holds(minutes);
  const { name, src, ...logo } = brand;

  return (
    <EmailFrame
      {...props}
      title={heading}
      preview={line ?? undefined}
      foot={
        <EmailFoot
          kind="service"
          sender={sender}
          reason={reason}
          // Not beside the button: whoever looks for the way out of a mail reads down here.
          links={links}
        />
      }
    >
      <EmailSection
        padding="lg"
        data-email-problem={
          href || code
            ? undefined
            : "This email has neither a button nor a code, so nobody can confirm anything with it."
        }
      >
        <EmailLogo name={name} src={src} {...logo} space={24} />
        <EmailHeading level={headingLevel} size="lg">
          {heading}
        </EmailHeading>
        {says ? <EmailText>{says}</EmailText> : null}
        {change ? (
          <EmailFacts
            facts={[
              { label: labels.from, value: change.from },
              { label: labels.to, value: <strong>{change.to}</strong> },
            ]}
          />
        ) : null}
        {href ? (
          <EmailButton href={href} size="lg" width="full" space={code ? 16 : 8}>
            {labels.button}
          </EmailButton>
        ) : null}
        {code ? (
          <EmailCode
            code={code}
            label={href ? labels.codeInstead : labels.code}
            site={site ?? undefined}
            space={8}
          />
        ) : null}
        {time ? (
          <EmailText size="sm" tone="muted" align="center">
            {time}
          </EmailText>
        ) : null}
        {href ? (
          // The text version has the address beside the button's words already.
          <EmailText size="sm" tone="muted" data-email-text="">
            {labels.address} <EmailLink href={href}>{href}</EmailLink>
          </EmailText>
        ) : null}
        {calm ? (
          <EmailText size="sm" tone="muted">
            {calm}
          </EmailText>
        ) : null}
      </EmailSection>
    </EmailFrame>
  );
}
