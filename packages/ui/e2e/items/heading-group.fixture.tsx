import { Heading, HeadingEyebrow, HeadingGroup, HeadingLead } from "glowyx-ui";

const words =
  "Every member looks after a bed of eight square metres, and the harvest stays theirs. ";

export function Parts() {
  return (
    <div style={{ fontFamily: "Arial", padding: 16 }}>
      <HeadingGroup size="lg" data-testid="all">
        <HeadingEyebrow variant="line">Garden</HeadingEyebrow>
        <Heading>Forty beds</Heading>
        <HeadingLead>{words}</HeadingLead>
      </HeadingGroup>
      <hr />
      <HeadingGroup size="lg" data-testid="heading">
        <Heading>Forty beds</Heading>
      </HeadingGroup>
      <hr />
      <style>{".far{margin-top:40px}"}</style>
      <HeadingGroup size="lg" data-testid="lead">
        <Heading>Forty beds</Heading>
        <HeadingLead className="far">{words}</HeadingLead>
      </HeadingGroup>
    </div>
  );
}

export function Middle() {
  return (
    <div style={{ fontFamily: "Arial", padding: 16 }}>
      <HeadingGroup align="center" data-testid="group">
        <HeadingEyebrow variant="pill">
          Beds that are free for next spring in all of our gardens by the river and on the hill
        </HeadingEyebrow>
        <Heading>Donaudampfschifffahrtsgesellschaftskapitaen</Heading>
        <HeadingLead>{words.repeat(3)}</HeadingLead>
      </HeadingGroup>
    </div>
  );
}
