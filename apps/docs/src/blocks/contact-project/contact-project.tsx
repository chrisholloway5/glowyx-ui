import {
  ContactDetails,
  type PlaceFacts,
  Section,
  SectionDescription,
  SectionHeader,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
  Timeline,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  budget as ourBudget,
  files as ourFiles,
  labels as ourLabels,
  locale as ourLocale,
  place as ourPlace,
  services as ourServices,
  steps as ourSteps,
  times as ourTimes,
  type ProjectService,
  type ProjectTime,
  text,
} from "./contact-project-data";
import { ContactProjectForm } from "./contact-project-form";

export interface ContactProjectProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  /** When you answer. It stands beside the button and in the answer. */
  reply?: ReactNode;
  /** What you do with what people write, best with a link to your notice. */
  privacy?: ReactNode;
  stepsTitle?: ReactNode;
  steps?: readonly { title: ReactNode; text?: ReactNode }[];
  placeTitle?: ReactNode;
  /** What it lacks leaves no gap. */
  place?: PlaceFacts | null;
  /** An empty list leaves its question out, and so do `times`, `budget` and `files`. */
  services?: readonly ProjectService[];
  times?: readonly ProjectTime[];
  budget?: { currency: string; steps: readonly number[] } | null;
  files?: { accept: string; maxSize: number; maxFiles: number } | null;
  /** A form of your own in place of ours, or ours with an `onSend` of its own. */
  form?: ReactNode;
  labels?: Partial<typeof ourLabels>;
  /** The language of the prices, the months and the country's name. */
  locale?: string;
}

/** An enquiry that can be answered with a price: what, when, for how much, and who asks. */
export function ContactProject({
  title = text.title,
  description = text.description,
  reply = text.reply,
  privacy = text.privacy,
  stepsTitle = text.stepsTitle,
  steps = ourSteps,
  placeTitle = text.placeTitle,
  place = ourPlace,
  services = ourServices,
  times = ourTimes,
  budget = ourBudget,
  files = ourFiles,
  form,
  labels: ownLabels,
  locale = ourLocale,
  ...props
}: ContactProjectProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const itemLevel = Math.min((props.headingLevel ?? 2) + 1, 6) as 3;
  const hasPlace = place && (place.address || place.email || place.phone);

  return (
    <Section {...props}>
      {/* The steps come last in the page's order, and on a wide page they stand under the title. */}
      <div className="grid grid-cols-1 gap-10 @5xl:grid-cols-12 @5xl:grid-rows-[auto_1fr] @5xl:gap-x-8">
        <SectionHeader className="mb-0 min-w-0 @5xl:col-span-4">
          <SectionTitle>{title}</SectionTitle>
          {description && <SectionDescription>{description}</SectionDescription>}
        </SectionHeader>
        <div className="min-w-0 @5xl:col-span-7 @5xl:col-start-6 @5xl:row-span-2 @5xl:row-start-1">
          {form ?? (
            <ContactProjectForm
              services={services}
              times={times}
              budget={budget}
              files={files}
              reply={reply}
              privacy={privacy}
              to={place?.name}
              mailTo={place?.email}
              headingLevel={itemLevel}
              labels={ownLabels}
              locale={locale}
            />
          )}
        </div>
        {(steps.length > 0 || hasPlace) && (
          <div className="grid min-w-0 content-start gap-10 self-start @2xl:grid-cols-2 @2xl:gap-x-8 @5xl:col-span-4 @5xl:row-start-2 @5xl:grid-cols-1 @5xl:[@media(min-height:40rem)]:sticky @5xl:[@media(min-height:40rem)]:top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+2rem)]">
            {steps.length > 0 && (
              <div className="min-w-0">
                <SectionItemTitle className="mb-4">{stepsTitle}</SectionItemTitle>
                <Timeline
                  marker="ring"
                  items={steps.map((step, i) => ({
                    id: String(i),
                    title: step.title,
                    description: step.text,
                  }))}
                />
              </div>
            )}
            {hasPlace && (
              <div className="min-w-0">
                <SectionItemTitle className="mb-4">{placeTitle}</SectionItemTitle>
                <ContactDetails
                  place={place}
                  show={["address", "email", "phone"]}
                  labels={labels}
                  locale={locale}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </Section>
  );
}
