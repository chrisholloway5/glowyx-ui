import { Code, Text } from "glowyx-ui";

export default function InlineCodeLongPath() {
  return (
    <Text size="body-sm" className="w-64 max-w-full rounded-lg border border-border p-4">
      The report is in{" "}
      <Code>reports/2026/quarter-four/regional-summaries/north_west_final.csv</Code> on the shared
      drive.
    </Text>
  );
}
