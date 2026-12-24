import { Button, Input, LayoutItem, Stack } from "glowyx-ui";

export default function StackFillAndHug() {
  return (
    <Stack direction="row" gap={2} width="fill" maxWidth="28rem" render={<search />}>
      <LayoutItem
        width="fill"
        render={<Input type="search" aria-label="Search orders" placeholder="Order number" />}
      />
      <Button>Search</Button>
    </Stack>
  );
}
