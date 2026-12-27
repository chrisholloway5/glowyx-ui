import { cn } from "cn";
import {
  buttonVariants,
  ContactDetails,
  type InstantLike,
  OpeningHoursStatus,
  OpeningHoursTable,
  type PlaceFacts,
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import { AccessibilityIcon, NavigationIcon, PhoneIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  type MapService,
  at as ourAt,
  labels as ourLabels,
  locale as ourLocale,
  place as ourPlace,
  plan as ourPlan,
  service as ourService,
  stepFree as ourStepFree,
  ways as ourWays,
  type StreetPlan,
  text,
  type Way,
} from "./contact-map-data";
import { callHref, wayTo } from "./contact-map-links";
import { ContactMapHours, ContactMapService } from "./contact-map-parts";
import { ContactMapPlan } from "./contact-map-plan";

export interface ContactMapProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  /** Where it is, in words: what the map shows, for those who don't see it. */
  where?: string;
  place?: PlaceFacts;
  /** A plan of your streets, drawn or as a picture. `null` has no map. */
  plan?: StreetPlan | null;
  /** The map of a service in place of the plan. It loads after a press, and never by itself. */
  service?: MapService | null;
  /** Where "Show the way" leads. Default: Google Maps with the address, which is asked nothing before the press. */
  wayHref?: string;
  ways?: readonly Way[];
  /** Whether somebody gets in without a step. `null` says that people can ask. */
  stepFree?: ReactNode;
  /** A moment that stands still, for a sample. */
  at?: InstantLike | null;
  /** The time on your server, so that its page says already whether you are open. */
  now?: InstantLike;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/** Where you are: a map that asks nobody for anything, today's hours, and how to get there. */
export function ContactMap({
  title = text.title,
  where = text.where,
  place = ourPlace,
  plan = ourPlan,
  service = ourService,
  wayHref = wayTo(place),
  ways = ourWays,
  stepFree = ourStepFree,
  at = ourAt,
  now,
  locale = ourLocale,
  labels: ownLabels,
  headingLevel = 2,
  ...props
}: ContactMapProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { name, phone, hours } = place;
  const Heading = `h${Math.min(headingLevel + 1, 6)}` as "h3";
  const SubHeading = `h${Math.min(headingLevel + 2, 6)}` as "h4";
  const hasMap = service !== null || plan !== null;
  // Nobody knows where the door is in the frame of a service, so the card stands beside that one.
  const isBeside = service !== null;

  const facts = (
    <div
      className={cn(
        "grid min-w-0 grid-cols-1 gap-x-10 gap-y-5 @2xl/section:rounded-xl @2xl/section:border @2xl/section:border-border @2xl/section:bg-card @2xl/section:p-6 @2xl/section:text-card-foreground",
        hasMap &&
          !isBeside &&
          "@2xl/section:z-1 @2xl/section:mx-6 @2xl/section:-mt-20 @2xl/section:shadow-lg @4xl/section:m-6 @4xl/section:w-(--facts) @4xl/section:self-center",
        hasMap ? "@2xl/section:@max-4xl/section:grid-cols-2" : "@2xl/section:grid-cols-2",
        // On a phone the map comes between the buttons and the hours.
        hasMap && "@max-2xl/section:contents",
      )}
    >
      <div className="grid min-w-0 content-start gap-4">
        <div className="grid min-w-0 gap-1">
          <Heading className="wrap-anywhere m-0 font-semibold text-lg/6">{name}</Heading>
          {hours && (
            <p className="m-0 text-sm/6">
              <OpeningHoursStatus className="text-sm/6" />
            </p>
          )}
        </div>
        {place.address && (
          <ContactDetails
            place={place}
            show={["address"]}
            icons={false}
            size="sm"
            from={place.address.country}
            directionsHref={false}
            copy={false}
            locale={locale}
            labels={{ address: labels.address }}
            className="[&_dt]:sr-only"
          />
        )}
        <div className="flex min-w-0 flex-wrap gap-3 empty:hidden *:max-w-full *:grow @2xl/section:*:grow-0">
          {wayHref && (
            <a
              href={wayHref}
              // Your server may know the country in it by another name than the browser.
              suppressHydrationWarning
              className={buttonVariants({ size: "lg" })}
            >
              <NavigationIcon />
              {labels.way}
            </a>
          )}
          {phone && (
            <a
              href={callHref(phone)}
              aria-label={labels.callNamed(phone)}
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              <PhoneIcon />
              {labels.call}
            </a>
          )}
        </div>
      </div>
      {hours && (
        <div className="min-w-0 @max-2xl/section:order-1">
          <OpeningHoursTable aria-label={labels.hours} />
        </div>
      )}
    </div>
  );

  const layout = cn(
    "grid min-w-0 grid-cols-1 gap-y-6 [--facts:22rem] @2xl/section:gap-y-0",
    isBeside
      ? "@2xl/section:gap-6 @4xl/section:grid-cols-[var(--facts)_minmax(0,1fr)]"
      : hasMap && "@4xl/section:*:col-start-1 @4xl/section:*:row-start-1",
  );
  const body = (
    <>
      {facts}
      {hasMap && (
        <div
          className={cn(
            "relative isolate h-56 min-w-0 overflow-hidden rounded-xl bg-background @2xl/section:h-96 @4xl/section:h-auto @4xl/section:min-h-[28rem]",
            !isBeside && "border border-border @2xl/section:@max-4xl/section:order-first",
          )}
        >
          {service ? (
            <ContactMapService service={service} title={name} labels={ownLabels} />
          ) : (
            plan && (
              <ContactMapPlan
                plan={plan}
                label={labels.map(where || name)}
                title={name}
                note={labels.pin}
              />
            )
          )}
        </div>
      )}
    </>
  );

  return (
    <Section headingLevel={headingLevel} {...props}>
      <SectionHeader>
        <SectionTitle>{title}</SectionTitle>
        {where && <SectionDescription>{where}</SectionDescription>}
      </SectionHeader>
      {hours ? (
        <ContactMapHours
          hours={hours}
          locale={locale}
          labels={ownLabels}
          {...(at !== null ? { at } : now !== undefined && { now })}
          className={cn("max-w-none", layout)}
        >
          {body}
        </ContactMapHours>
      ) : (
        <div className={layout}>{body}</div>
      )}
      <div className="mt-10 grid min-w-0 grid-cols-1 gap-x-10 gap-y-8 @2xl/section:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]">
        <Heading className="sr-only">{labels.ways}</Heading>
        {[
          ...ways,
          {
            icon: <AccessibilityIcon />,
            title: labels.stepFree,
            text: stepFree ?? labels.ask(phone ?? null),
          },
        ].map(({ icon, title, text }) => (
          <div key={title} className="flex min-w-0 gap-3">
            {icon && (
              <span aria-hidden="true" className="mt-0.5 shrink-0 text-muted-foreground *:size-5">
                {icon}
              </span>
            )}
            <div className="min-w-0">
              <SubHeading className="wrap-anywhere m-0 font-semibold text-base/6">
                {title}
              </SubHeading>
              <p className="m-0 mt-1 text-pretty text-muted-foreground text-sm/6">{text}</p>
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}
