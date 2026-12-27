import { FootnoteList, FootnoteRef, Footnotes, Link, Prose } from "glowyx-ui";

export default function FootnotesArticle() {
  return (
    <Footnotes>
      <Prose render={<article />}>
        <h2>The lamp on Skerry Rock</h2>
        <p>
          The first lamp burned whale oil
          <FootnoteRef id="oil">
            About nine litres in a winter night. The keeper wrote down every one of them.
          </FootnoteRef>{" "}
          and was seen from twelve miles away.
          <FootnoteRef id="miles">Nautical miles, so some 22 kilometres.</FootnoteRef> Nobody has
          lived out there since 1987. The light goes on by itself, half an hour before sunset.
          <FootnoteRef id="sunset">
            The times are those of the <Link href="#almanac">almanac</Link>, not of a sensor: gulls
            sat on the sensor.
          </FootnoteRef>
        </p>
        <FootnoteList headingLevel={3} />
      </Prose>
    </Footnotes>
  );
}
