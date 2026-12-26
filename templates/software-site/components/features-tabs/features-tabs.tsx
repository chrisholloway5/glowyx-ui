"use client";

import { cn } from "cn";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  IconButton,
  Link,
  List,
  ListItem,
  Section,
  SectionDescription,
  SectionHeader,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useAutoAdvance,
  useHydrated,
} from "glowyx-ui";
import { ArrowRightIcon, PauseIcon, PlayIcon } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import {
  features as ourFeatures,
  labels as ourLabels,
  type TabFeature,
  text,
} from "./features-tabs-data";

export interface FeaturesTabsProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  /** Three to five. */
  features?: readonly TabFeature[];
  /**
   * Shows one after the other, for one round. It waits for the pointer and the focus, has a button to stop
   * it, and never starts with reduced motion.
   */
  autoAdvance?: boolean;
  labels?: Partial<typeof ourLabels>;
}

/** What one feature says. In the row of tabs it has a heading; in the accordion that is the button. */
function Words({ feature, heading }: { feature: TabFeature; heading: boolean }) {
  return (
    <>
      {heading ? (
        <SectionItemTitle size="lg">{feature.title}</SectionItemTitle>
      ) : (
        <p className="font-medium text-base text-foreground">{feature.title}</p>
      )}
      <p className={cn("text-pretty text-muted-foreground", heading ? "mt-3" : "mt-1.5")}>
        {feature.description}
      </p>
      {feature.points && (
        <List marker="check" tone="primary" size="sm" spacing="roomy" className="mt-5">
          {feature.points.map((point) => (
            <ListItem key={point} markerLabel="">
              {point}
            </ListItem>
          ))}
        </List>
      )}
      {feature.link && (
        <Link
          href={feature.link.href}
          standalone
          variant="quiet"
          icon={<ArrowRightIcon className="rtl:-scale-x-100" />}
          className="mt-6 font-medium"
        >
          {feature.link.label}
        </Link>
      )}
    </>
  );
}

/** A few features, one at a time: tabs over a card, and an accordion where there is no room for a row of them. */
export function FeaturesTabs({
  title = text.title,
  description = text.description,
  features = ourFeatures,
  autoAdvance = false,
  labels: ownLabels,
  headingLevel = 2,
  ...props
}: FeaturesTabsProps) {
  const labels = { ...ourLabels, ...ownLabels };
  // One state for both forms: turning a phone keeps the feature that somebody reads about.
  const [chosen, setChosen] = useState(features[0]?.id ?? "");
  const [closed, setClosed] = useState(false);
  const region = useRef<HTMLDivElement>(null);
  // A drawing weighs more than all the words here, and nobody sees another one until the script is there.
  const withScript = useHydrated();
  const pictureOf = ({ id, picture }: TabFeature) => (withScript || id === chosen) && picture;
  const advance = useAutoAdvance({
    ref: region,
    count: features.length,
    value: features.findIndex(({ id }) => id === chosen),
    onValueChange: (place) => setChosen(features[place]?.id ?? chosen),
    enabled: autoAdvance,
  });

  return (
    <Section headingLevel={headingLevel} {...props}>
      <SectionHeader align="center">
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>

      {/* Both forms are in the page and CSS shows one, so nothing jumps when the script arrives. */}
      <div ref={region} className="@max-2xl:hidden">
        <Tabs
          value={chosen}
          onValueChange={(value: string) => {
            advance.stop();
            setChosen(value);
          }}
          className="gap-5"
        >
          {/* The button comes with the script. It has a column of its own, so it moves no tab. */}
          <div className="grid grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-2">
            <TabsList aria-label={labels.tabs} size="lg" className="col-start-2 max-w-full">
              {features.map(({ id, label, icon }) => (
                <TabsTrigger key={id} value={id} className="px-5">
                  <span aria-hidden="true" className="contents">
                    {icon}
                  </span>
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
            {advance.canPlay && (
              <IconButton
                label={advance.playing ? labels.pause : labels.play}
                variant="ghost"
                className="col-start-3"
                onClick={advance.toggle}
              >
                {advance.playing ? <PauseIcon /> : <PlayIcon />}
              </IconButton>
            )}
          </div>
          {features.map((feature) => (
            <TabsContent key={feature.id} value={feature.id} keepMounted className="rounded-2xl">
              {/* The picture has one shape and is the taller side, so every panel is equally high. */}
              <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-border bg-card @5xl:grid-cols-12">
                <div className="flex flex-col items-start justify-center p-8 *:max-w-full @5xl:order-first @5xl:col-span-5 @5xl:p-12">
                  <Words feature={feature} heading />
                </div>
                <div className="order-first border-border bg-primary/6 px-8 pt-8 @5xl:order-none @5xl:col-span-7 @5xl:border-s @5xl:py-12 @5xl:ps-12 @5xl:pe-0">
                  <div className="overflow-hidden rounded-t-xl border border-border bg-background shadow-lg shadow-primary/5 @max-5xl:border-b-0 @max-5xl:max-h-80 @5xl:rounded-s-xl @5xl:rounded-e-none @5xl:border-e-0">
                    {pictureOf(feature)}
                  </div>
                </div>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>

      <Accordion
        value={closed ? [] : [chosen]}
        onValueChange={(value: string[]) => {
          // Without a part open the wide form still needs a tab.
          setClosed(value.length === 0);
          if (value[0]) setChosen(value[0]);
        }}
        className="border-border border-y @2xl:hidden"
      >
        {features.map((feature) => (
          <AccordionItem key={feature.id} value={feature.id}>
            <AccordionTrigger
              headingLevel={(headingLevel + 1) as 2 | 3 | 4 | 5 | 6}
              className="text-base"
            >
              <span className="flex items-center gap-3 [&_svg]:size-5 [&_svg]:text-primary">
                <span aria-hidden="true" className="contents">
                  {feature.icon}
                </span>
                {feature.label}
              </span>
            </AccordionTrigger>
            <AccordionContent>
              {pictureOf(feature) && (
                <div className="mb-5 overflow-hidden rounded-lg border border-border">
                  {feature.picture}
                </div>
              )}
              <Words feature={feature} heading={false} />
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </Section>
  );
}
