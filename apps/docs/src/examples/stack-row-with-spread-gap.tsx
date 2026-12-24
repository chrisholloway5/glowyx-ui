import { Button, Stack } from "glowyx-ui";

export default function StackRowWithSpreadGap() {
  return (
    <Stack direction="row" justify="between" align="center" wrap width="fill">
      <h3 className="font-semibold text-lg">Invoices</h3>
      <Stack direction="row" gap={2}>
        <Button variant="outline">Export</Button>
        <Button>New invoice</Button>
      </Stack>
    </Stack>
  );
}
