import { cn } from "cn";
import {
  buttonVariants,
  ContactDetail,
  ContactDetails,
  Link,
  type PlaceFacts,
  Section,
  SectionActions,
  SectionDescription,
  SectionHeader,
  SectionItemTitle,
  SectionPanel,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import { MailIcon, PhoneIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  labels as ourLabels,
  locale as ourLocale,
  place as ourPlace,
  topics as ourTopics,
  text,
} from "./contact-split-data";
import { ContactSplitForm } from "./contact-split-form";

export interface ContactSplitProps extends Omit<SectionProps, "title" | "children"> {
  /** `inverse` puts the facts on a dark ground. */
  look?: "plain" | "inverse";
  title?: ReactNode;
  description?: ReactNode;
  /** When you answer. It stands under the title, beside the button and in the answer. */
  reply?: ReactNode;
  /** What you do with an address, best with a link to your notice. */
  privacy?: ReactNode;
  /** What it lacks leaves no gap. */
  place?: PlaceFacts;
  /** A text, or an `OpeningHours`, which knows whether you are there now. */
  hours?: ReactNode;
  formTitle?: string;
  topics?: readonly string[];
  /** A form of your own in place of ours. */
  form?: ReactNode;
  labels?: Partial<typeof ourLabels>;
  /** The language of the country's name. */
  locale?: string;
}

/** The ways to reach you on one side, and a form on the other. */
export function ContactSplit({
  look = "plain",
  title = text.title,
  description = text.description,
  reply = text.reply,
  privacy = text.privacy,
  place = ourPlace,
  hours = text.hours,
  formTitle = text.formTitle,
  topics = ourTopics,
  form,
  labels: ownLabels,
  locale = ourLocale,
  ...props
}: ContactSplitProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { phone, email } = place;
  const inverse = look === "inverse";

  const facts = (
    <>
      <SectionHeader className="mb-10">
        <SectionTitle>{title}</SectionTitle>
        {(description || reply) && (
          <SectionDescription>
            {description} {reply}
          </SectionDescription>
        )}
        {(phone || email) && (
          // On a phone the two that matter most are buttons, in place of their lines below.
          <SectionActions stretch className="@2xl:hidden">
            {phone && (
              <a
                href={`tel:${phone.replace(/[^+\d]/g, "")}`}
                aria-label={labels.call(phone)}
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                <PhoneIcon />
                <bdi>{phone}</bdi>
              </a>
            )}
            {email && (
              <a
                href={`mailto:${email}`}
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                <MailIcon />
                <bdi>{email}</bdi>
              </a>
            )}
          </SectionActions>
        )}
      </SectionHeader>
      <ContactDetails
        place={place}
        show={["phone", "email", "address", "area"]}
        labels={labels}
        locale={locale}
        // The list is a container too, so its lines ask for the section's width by name.
        className="@2xl:@max-5xl:grid-cols-2 @2xl:@max-5xl:gap-x-8 @max-2xl/section:*:data-[kind=email]:hidden @max-2xl/section:*:data-[kind=phone]:hidden"
      >
        {hours && (
          <ContactDetail kind="hours" term={labels.hours}>
            {hours}
          </ContactDetail>
        )}
      </ContactDetails>
    </>
  );

  return (
    <Section {...props}>
      <div
        className={cn(
          "grid grid-cols-1 gap-10 @5xl:grid-cols-12",
          inverse
            ? // Its corners run along those of the dark panel.
              "@5xl:gap-0 @5xl:rounded-[calc(var(--glowyx-section-parts-panel-radius,var(--radius)*1.75)+0.5rem)] @5xl:border @5xl:border-border @5xl:p-2"
            : "items-start @5xl:gap-x-8",
        )}
      >
        {inverse ? (
          <SectionPanel tone="inverse" bleed className="@5xl:col-span-5 @5xl:px-10">
            {facts}
          </SectionPanel>
        ) : (
          <div className="min-w-0 @5xl:col-span-5">{facts}</div>
        )}
        <div
          className={cn(
            "min-w-0",
            inverse
              ? "@5xl:col-span-7 @5xl:p-12"
              : "rounded-2xl border border-border bg-card p-5 text-card-foreground @2xl:p-8 @5xl:col-span-6 @5xl:col-start-7",
          )}
        >
          {form ?? (
            <>
              <SectionItemTitle size="md" className="mb-6">
                {formTitle}
              </SectionItemTitle>
              {/* Without a script nobody would get what somebody has written into it. */}
              {email && (
                <p className="hidden wrap-anywhere noscript:block">
                  {labels.noScript} <Link href={`mailto:${email}`}>{email}</Link>
                </p>
              )}
              <div className={cn(email && "noscript:hidden")}>
                <ContactSplitForm
                  label={formTitle}
                  topics={topics}
                  reply={reply}
                  privacy={privacy}
                  mailTo={email}
                  headingLevel={Math.min((props.headingLevel ?? 2) + 1, 6) as 3}
                  labels={ownLabels}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </Section>
  );
}
