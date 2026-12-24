import { pageMetadata } from "../../site/page-metadata";
import { P, Section, TextLink } from "../../site/prose";
import { SiteHeader } from "../../site/site-header";
import { StructuredData } from "../../site/structured-data";
import { Customiser } from "../../theme/customiser";
import { Scene } from "../../theme/scene";

export const metadata = pageMetadata("/theme/");

export default function ThemePage() {
  return (
    <>
      <StructuredData path="/theme/" />
      <SiteHeader />
      <main
        id="content"
        tabIndex={-1}
        className="mx-auto flex max-w-7xl flex-col gap-14 px-(--gutter) py-10 outline-none"
      >
        <Customiser>
          <Scene />
        </Customiser>
        <Section id="how-it-works" title="How one colour makes a theme">
          <P>
            The surfaces, borders and text take a trace of your colour. Two companions come from
            across the colour wheel, for the glows and the charts.
          </P>
          <P>
            Then each colour is measured against everything it sits on. One that text needs, or that
            marks the edge of a control, is moved darker or lighter until it passes: 4.5:1 for text,
            and 3:1 for control edges and chart marks. Your own colour moves only when it has to.
          </P>
          <P>
            The colours for success, warning, information and errors stay as they are, because they
            mean the same thing in every theme. To change one, or any other colour by itself, see{" "}
            <TextLink href="/docs/theming/">Theming by hand</TextLink>.
          </P>
        </Section>
      </main>
    </>
  );
}
