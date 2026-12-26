import { Heading, Text } from "glowyx-ui";

export default function HeadingDisplay() {
  return (
    <div className="@container w-full max-w-2xl">
      <Heading size="display-lg" align="center">
        Plan the week in the time it takes to make tea
      </Heading>
      <Text size="lead" align="center" measure="narrow" className="mt-5">
        One page for the whole team: who is where, what is due, and what can wait until Monday.
      </Text>
    </div>
  );
}
