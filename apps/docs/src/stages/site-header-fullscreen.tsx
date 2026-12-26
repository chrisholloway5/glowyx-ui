import { SamplePicture, Section, SectionDescription, SectionHeader, SectionTitle } from "glowyx-ui";
import {
  SiteHeaderFullscreen,
  type SiteHeaderFullscreenProps,
} from "../blocks/site-header-fullscreen/site-header-fullscreen";

/** The header on the page it is for: one sentence, and a picture that is larger than the window. */
export default function StudioPage(props: SiteHeaderFullscreenProps) {
  return (
    <>
      <SiteHeaderFullscreen {...props} />
      <Section spacing="sm">
        <SectionHeader>
          <SectionTitle className="text-balance">
            Ground to sit on, in the middle of town
          </SectionTitle>
          <SectionDescription>
            Sillmoor makes gardens for schools, courtyards and squares, in Ghent and an hour around.
          </SectionDescription>
        </SectionHeader>
        <div className="mt-10 aspect-3/2 overflow-hidden rounded-lg *:size-full *:object-cover">
          <SamplePicture scene="hills" />
        </div>
      </Section>
    </>
  );
}
