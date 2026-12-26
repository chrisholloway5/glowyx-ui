import { Code, Heading, Link, Text } from "glowyx-ui";

export default function InlineCodeInAHeading() {
  return (
    <div className="grid max-w-prose gap-2">
      <Heading level={3} size="title-lg">
        What <Code>base</Code> does
      </Heading>
      <Text>
        It is the folder your site stands in. Set it together with{" "}
        <Link href="#site">
          <Code>site</Code>
        </Link>
        , or links in your feed lead to the wrong place.
      </Text>
    </div>
  );
}
