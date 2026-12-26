import { Heading, ImageCover, ImageCoverContent, Link, SamplePicture, Text } from "glowyx-ui";

export default function ImageCoverPanel() {
  return (
    <ImageCover
      scrim="panel"
      ratio={2}
      picture={<SamplePicture scene="workshop" focus="end" label="" />}
    >
      <ImageCoverContent>
        <Heading level={3} size="title-md">
          Bring the chair, take home the skill
        </Heading>
        <Text size="body-sm" tone="muted">
          On the first Sunday of the month the workshop is open to all. Somebody shows you how a leg
          is glued, a seat is woven or a drawer is made to run again, and you do it yourself. Tools
          are there; wood and glue cost what they cost us.
        </Text>
        <Link href="#sundays" className="text-sm">
          The next three Sundays
        </Link>
      </ImageCoverContent>
    </ImageCover>
  );
}
