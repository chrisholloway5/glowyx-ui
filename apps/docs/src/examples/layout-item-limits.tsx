import { Button, Input, LayoutItem, Stack } from "glowyx-ui";

export default function LayoutItemLimits() {
  return (
    <Stack direction="row" gap={2} wrap justify="between" width="fill">
      <LayoutItem
        width="fill"
        minWidth="200px"
        maxWidth="400px"
        render={<Input type="search" aria-label="Search people" placeholder="Name or email" />}
      />
      <Button>Invite people</Button>
    </Stack>
  );
}
