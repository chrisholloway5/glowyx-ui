import { Text } from "glowyx-ui";

export default function TextStyles() {
  return (
    <div className="grid w-full max-w-xl gap-5">
      <Text size="eyebrow" tone="primary">
        Field notes
      </Text>
      <Text size="lead">A wet spring, an early harvest, and what the bees made of both.</Text>
      <Text size="body-lg">The first hives woke in February, three weeks before the willows.</Text>
      <Text size="body">
        We fed them for ten days. By the end of March the stronger colonies had filled two frames,
        and the weaker ones had caught up by May.
      </Text>
      <Text size="body-sm">Weights are taken on Sunday evenings, when everybody is home.</Text>
      <Text size="label">Hive 7, north orchard</Text>
      <Text size="caption" tone="muted">
        Last weighed on 11 May
      </Text>
    </div>
  );
}
