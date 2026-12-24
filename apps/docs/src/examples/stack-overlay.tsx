import { Badge, Button, LayoutItem, Stack } from "glowyx-ui";

export default function StackOverlay() {
  return (
    <Stack
      gap={4}
      padding={5}
      width="fill"
      maxWidth="22rem"
      className="rounded-xl border border-border bg-card text-card-foreground"
    >
      <Stack gap={1}>
        <p className="font-medium">Team plan</p>
        <p className="text-muted-foreground text-sm">Ten seats, shared themes and review links.</p>
      </Stack>
      <LayoutItem place="top-end" inset={4} render={<Badge variant="secondary" />}>
        Popular
      </LayoutItem>
      <Button variant="outline">Choose this plan</Button>
    </Stack>
  );
}
