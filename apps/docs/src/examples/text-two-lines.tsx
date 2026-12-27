import { Card, CardContent, Heading, Text } from "glowyx-ui";

export default function TextTwoLines() {
  return (
    <Card className="w-full max-w-xs">
      <CardContent className="grid gap-2">
        <Heading level={3} size="title-sm">
          The night train north
        </Heading>
        <Text size="body-sm" tone="muted" lines={2}>
          It leaves at ten, and by the time the lamps go out the last suburb is behind you. Bring a
          book for the first hour and nothing for the rest: the windows are better.
        </Text>
      </CardContent>
    </Card>
  );
}
