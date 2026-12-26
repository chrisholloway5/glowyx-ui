import { Section, SectionDescription, SectionHeader, SectionTitle } from "glowyx-ui";
import { HeroPictureFull } from "../blocks/hero-picture-full/hero-picture-full";
import {
  SiteHeaderOverHero,
  type SiteHeaderOverHeroProps,
} from "../blocks/site-header-over-hero/site-header-over-hero";

/** What the reserve tells below its picture. */
const returned = [
  "Curlew: 14 pairs, and none for thirty years before",
  "Sea lavender on the two southern fields",
  "Eels in the old ditch, as long as a forearm",
  "Fog that stays until ten, as people here remember it",
];

/** The top of a page: the bar on its picture, and enough below for the picture to go. */
export default function OverHero({ over = "picture", tone, ...props }: SiteHeaderOverHeroProps) {
  return (
    <>
      <SiteHeaderOverHero {...props} over={over} {...(tone && { tone })} />
      {over && <HeroPictureFull id={over} underHeader {...(tone && { tone })} />}
      <Section id="returned" className="min-h-[110vh]">
        <SectionHeader>
          <SectionTitle>What has come back</SectionTitle>
          <SectionDescription>Counted by the people who walk here every week.</SectionDescription>
        </SectionHeader>
        <ul className="m-0 grid list-none gap-0 p-0">
          {returned.map((line) => (
            <li key={line} className="border-border border-t py-4">
              {line}
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
