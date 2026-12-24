import { Text } from "glowyx-ui";

export default function TextInTheMiddle() {
  return (
    <div className="w-full rounded-xl bg-primary p-8 text-primary-foreground">
      <Text size="lead" tone="inherit" align="center" measure="narrow" wrap="balance">
        The library is open on Sundays again, from noon until the last reader has gone home.
      </Text>
    </div>
  );
}
