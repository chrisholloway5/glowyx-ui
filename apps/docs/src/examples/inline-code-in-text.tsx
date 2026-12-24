import { Code, Text } from "glowyx-ui";

export default function InlineCodeInText() {
  return (
    <Text className="max-w-prose">
      Run <Code>npm run build</Code> before you publish. It writes the pages to <Code>dist</Code>,
      and stops with <Code render={<samp />}>exit 1</Code> when a link leads nowhere. Add{" "}
      <Code>--watch</Code> to build again after each change.
    </Text>
  );
}
