import { Button, Stack } from "glowyx-ui";

function Storage() {
  return (
    <Stack
      respondTo="container"
      direction={{ base: "column", sm: "row" }}
      align={{ sm: "center" }}
      justify="between"
    >
      <Stack gap={1}>
        <p className="font-medium">Storage</p>
        <p className="text-muted-foreground text-sm">18 of 20 GB are in use.</p>
      </Stack>
      <Button variant="outline">Get more</Button>
    </Stack>
  );
}

export default function StackInAPanel() {
  return (
    <Stack width="fill">
      <div className="@container rounded-xl border border-border p-4">
        <Storage />
      </div>
      <div className="@container w-60 rounded-xl border border-border p-4">
        <Storage />
      </div>
    </Stack>
  );
}
